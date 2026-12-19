import { useState } from 'react'
import { Loader2, Download } from 'lucide-react'
import { toast } from 'sonner'
import api from '@/services/api/axios'
import { apiError } from '@/services/api'
import useApi from '@/shared/hooks/useApi'
import useAutoRetry from '@/shared/hooks/useAutoRetry'
import { currentLanguage } from '@/i18n/translate'

/** Asks the server for a report PDF and saves it. Hidden when the admin has switched PDFs off. */
export default function PdfButton({ url, body, fileName }) {
  const [saving, setSaving] = useState(false)
  const { data: tools, error, reload } = useApi('/user/tools')
  useAutoRetry(error, reload)
  const pdf = tools?.kundliPdf
  // the price could not be read (server busy or no network): say so, never drop the button silently
  if (!pdf) return error ? <button onClick={reload} className="w-full rounded-xl py-3 text-[13px] font-semibold text-indigo-900 ring-1 ring-amber-300">Could not load the download button. Tap to try again</button> : null
  if (!pdf.enabled) return null

  const download = async () => {
    setSaving(true)
    try {
      const { data } = await api.post(url, { ...body, lang: currentLanguage() }, { responseType: 'blob', timeout: 300000 })
      const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(data), download: fileName })
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
      reload() // the number of free downloads left has changed
    } catch (e) {
      // an error also arrives as a blob here, so read the message out of it
      const message = await e.response?.data?.text?.().then((t) => JSON.parse(t).message).catch(() => '')
      toast.error(message || apiError(e, 'Could not download the PDF'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
    <button onClick={download} disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[14px] font-bold text-indigo-950 shadow-md disabled:opacity-60">
      {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}{saving ? 'Preparing PDF, please wait…' : `Download PDF · ${!(pdf.charge > 0) ? 'Free' : pdf.freeLeft > 0 ? `Free (${pdf.freeLeft} left)` : `₹${pdf.charge}`}`}
    </button>
      {pdf.charge > 0 && pdf.freeTotal > 0 && <p className="mt-1.5 text-center text-[11px] text-slate-500">{pdf.freeLeft > 0 ? `${pdf.freeLeft} of ${pdf.freeTotal} free downloads left, then ₹${pdf.charge} each` : `Your ${pdf.freeTotal} free downloads are used. Each PDF is now ₹${pdf.charge}`}</p>}
    </div>
  )
}
