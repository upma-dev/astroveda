const LINK = /([\w.+-]+@[\w-]+(?:\.[\w-]+)+|\+?\d[\d ]{8,14}\d)/
/** A mail address or phone number in the text can be tapped. */
const withLinks = (text) => text.split(LINK).map((part, i) => (i % 2
  ? <a key={i} href={part.includes('@') ? `mailto:${part}` : `tel:${part.replace(/ /g, '')}`} translate="no" className="break-words font-medium text-indigo-700 underline underline-offset-4">{part}</a>
  : part))
const idOf = (heading) => heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Renders the plain text the admin writes for a legal page: "# Heading", "- bullet", blank line = new paragraph. A heading can be linked to: "# Delete account" is #delete-account. */
export default function LegalText({ text = '' }) {
  const blocks = []
  let list = null
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (line.startsWith('- ')) { if (!list) { list = []; blocks.push({ t: 'ul', items: list }) } list.push(line.slice(2)); continue }
    list = null
    if (!line) continue
    if (line.startsWith('# ')) blocks.push({ t: 'h', text: line.slice(2) })
    else blocks.push({ t: 'p', text: line })
  }
  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-slate-700">
      {blocks.map((b, i) => (b.t === 'h'
        ? <h2 key={i} id={idOf(b.text)} className="!mt-7 scroll-mt-6 font-[Outfit] text-lg font-semibold text-indigo-950">{b.text}</h2>
        : b.t === 'ul'
          ? <ul key={i} className="list-disc space-y-1.5 pl-6">{b.items.map((it, j) => <li key={j}>{withLinks(it)}</li>)}</ul>
          : <p key={i}>{withLinks(b.text)}</p>))}
    </div>
  )
}
