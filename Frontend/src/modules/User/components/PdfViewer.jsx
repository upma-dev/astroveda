import { useEffect, useRef, useState } from 'react'
import { apiError } from '@/services/api'
import api from '@/services/api/axios'
import { currentLanguage } from '@/i18n/translate'

/**
 * The report PDF shown inside the screen. Phones cannot show a PDF in a frame, so the pages are drawn on canvases
 * with pdf.js (loaded only when needed). Downloading stays with its own button.
 */
export default function PdfViewer({ url, body }) {
  const holder = useRef(null)
  const [state, setState] = useState('Preparing your report…')
  const request = JSON.stringify(body)

  useEffect(() => {
    let gone = false
    let task = null
    const show = async () => {
      setState('Preparing your report…')
      holder.current.replaceChildren()
      try {
        const [pdfjs, worker, res] = await Promise.all([
          import('pdfjs-dist/legacy/build/pdf.mjs'),
          import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker'), // bundled as a .js file: some servers send .mjs with the wrong type
          api.post(url, { ...JSON.parse(request), lang: currentLanguage() }, { responseType: 'arraybuffer', timeout: 120000 }),
        ])
        if (gone) return
        pdfjs.GlobalWorkerOptions.workerPort = new worker.default()
        task = pdfjs.getDocument({ data: new Uint8Array(res.data) })
        const doc = await task.promise
        const width = holder.current.clientWidth * Math.min(window.devicePixelRatio || 1, 2)
        for (let n = 1; n <= doc.numPages && !gone; n++) {
          const page = await doc.getPage(n)
          const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width })
          const canvas = document.createElement('canvas')
          canvas.width = viewport.width
          canvas.height = viewport.height
          canvas.className = 'block w-full rounded-lg bg-white shadow ring-1 ring-amber-200'
          await page.render({ canvasContext: canvas.getContext('2d'), canvas, viewport }).promise
          if (gone) return
          holder.current.appendChild(canvas)
          setState('')
        }
      } catch (e) {
        // an error also arrives as bytes here, so read the message out of them
        let message = ''
        try { message = JSON.parse(new TextDecoder().decode(e.response.data)).message } catch { /* not a server message */ }
        if (!gone) setState(message || apiError(e, 'Could not show the report'))
      }
    }
    show()
    return () => { gone = true; task?.destroy() }
  }, [url, request])

  return (
    <div>
      {state && <p className="rounded-xl bg-amber-50 p-4 text-center text-[13px] text-amber-800">{state}</p>}
      <div ref={holder} className="space-y-2" />
    </div>
  )
}
