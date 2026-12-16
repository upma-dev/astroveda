/** Renders the plain text the admin writes for a legal page: "# Heading", "- bullet", blank line = new paragraph. */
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
        ? <h2 key={i} className="!mt-7 font-[Outfit] text-lg font-semibold text-indigo-950">{b.text}</h2>
        : b.t === 'ul'
          ? <ul key={i} className="list-disc space-y-1.5 pl-6">{b.items.map((it, j) => <li key={j}>{it}</li>)}</ul>
          : <p key={i}>{b.text}</p>))}
    </div>
  )
}
