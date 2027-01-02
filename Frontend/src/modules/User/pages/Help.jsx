import { Link } from 'react-router-dom'
import { ChevronDown, MessageSquare, History } from 'lucide-react'
import { PageHead } from '@user/components/KundliBits'

export const FAQ = [
  ['How do I consult an astrologer?', 'Open Astrologers, choose one and pick chat, voice or video. You can start now if they are online, or book a time.'],
  ['How do I add money and how is it used?', 'Open Wallet and add money. Consultations and paid reports are taken from your wallet balance.'],
  ['An astrologer declined or did not join. What about my money?', 'If an astrologer declines a booking, the amount goes back to your wallet. If anything looks wrong, send us a message below.'],
  ['How do I download my Kundli or Kundli Milan PDF?', 'Make the Kundli or the match first, then press Download PDF under the result. The same PDF can be downloaded again free for 24 hours.'],
  ['My Kundli looks wrong.', 'Please check the date, time and place of birth. A wrong time changes the Ascendant and the houses.'],
  ['Where do I see my orders?', 'Open My orders from the menu to follow delivery or ask for help with an order.'],
  ['How do I change the language?', 'Open the menu and choose Change language.'],
  ['How do I delete my account?', 'Open Profile and choose Delete account.'],
]

export default function Help() {
  return (
    <div className="pb-6">
      <PageHead title="Help center" subtitle="Common questions and contact" />
      <div className="space-y-2 px-4">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-amber-200/70">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13px] font-semibold text-indigo-950">{q}<ChevronDown className="h-4 w-4 shrink-0 text-amber-600 transition-transform group-open:rotate-180" /></summary>
            <p className="mt-2 text-[13px] leading-relaxed text-slate-600">{a}</p>
          </details>
        ))}
        <Link to="/user/shop/support" className="!mt-4 flex items-center justify-center gap-2 rounded-xl bg-brand-900 py-3 text-[14px] font-semibold text-white shadow-md"><MessageSquare className="h-4 w-4" />Send us a message</Link>
        <Link to="/user/history" className="flex items-center justify-center gap-2 rounded-xl py-3 text-[13px] font-medium text-indigo-900 ring-1 ring-amber-300"><History className="h-4 w-4" />See my history</Link>
      </div>
    </div>
  )
}
