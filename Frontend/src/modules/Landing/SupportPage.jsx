import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown, MessageSquare, UserX } from 'lucide-react'
import { publicAPI } from '@/services/api'
import useAppConfig from '@/modules/auth/useAppConfig'
import { FAQ } from '@user/pages/Help'
import PublicPage from './PublicPage'
import { contactsOf } from './contacts'

const PARTNER_FAQ = [
  ['How do I join as an astrologer or a vendor?', 'Open the partner app, choose astrologer or vendor and log in with your mobile number. Fill in your details; you can start once our team has approved your account.'],
  ['Why can I not get bookings yet?', 'New accounts are checked first. After approval, turn yourself online so that customers can reach you.'],
  ['Where do I see my earnings?', 'Open Earnings in the partner app.'],
  ['How do I change my services, timings or products?', 'Astrologers change services and timings in Profile. Vendors change their products in Products.'],
  ['How do I delete my account?', 'Open Profile and choose Delete account.'],
]
const KINDS = {
  user: { to: '/support', tab: 'Customers', faq: FAQ, message: ['/user/shop/support', 'Log in and send us a message'], erased: 'Your profile, photo, birth details, family members, saved addresses and AI chats are erased for good. Your wallet balance cannot be used afterwards. Past orders and payments are kept in anonymous form for our records.' },
  partner: { to: '/support/partner', tab: 'Astrologers & vendors', faq: PARTNER_FAQ, erased: 'Your profile, photo, KYC, services and timings are erased and your products are hidden. This cannot be undone. Past bills are kept.' },
}
const CARD = 'rounded-3xl bg-white p-6 shadow-[0_14px_40px_-24px_rgba(120,80,20,.5)] ring-1 ring-amber-200/70 sm:p-8'

/** /support and /support/partner: help without a login (the app stores ask for such a page). #delete-account is the address for deleting an account. */
export default function SupportPage({ kind = 'user' }) {
  const { hash } = useLocation()
  const { business = {} } = useAppConfig()
  const [footer, setFooter] = useState({})
  const k = KINDS[kind]
  const contacts = contactsOf(footer, business)

  useEffect(() => { document.title = 'Help & support · Astro Samadhan' }, [])
  useEffect(() => {
    let alive = true
    publicAPI.landing().then((d) => alive && setFooter(d.content?.footer || {})).catch(() => {})
    return () => { alive = false }
  }, [])
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView(); else window.scrollTo(0, 0) }, [hash, kind, contacts.length])

  return (
    <PublicPage footer={footer}>
      <h1 className="text-4xl font-semibold text-indigo-950">Help &amp; support</h1>
      <p className="mt-2 text-sm text-slate-600">Answers to common questions, and how to reach us.</p>
      <nav className="mt-5 flex gap-2">
        {Object.entries(KINDS).map(([id, x]) => <Link key={id} to={x.to} replace aria-current={id === kind ? 'page' : undefined} className={`rounded-full px-4 py-2 text-sm font-semibold ${id === kind ? 'bg-brand-900 text-white' : 'bg-white text-indigo-950 ring-1 ring-amber-300'}`}>{x.tab}</Link>)}
      </nav>

      {(contacts.length > 0 || k.message) && (
        <section className={`mt-6 ${CARD}`}>
          <h2 className="text-xl font-semibold text-indigo-950">Contact us</h2>
          {contacts.length > 0 && (
            <ul className="mt-4 space-y-3 text-[15px] text-slate-700">
              {contacts.map(([Icon, text, href]) => <li key={text} className="flex items-start gap-3"><Icon className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />{href ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="min-w-0 break-words font-medium text-indigo-900 underline decoration-amber-400 underline-offset-4">{text}</a> : <span>{text}</span>}</li>)}
            </ul>
          )}
          {k.message && <Link to={k.message[0]} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-900 px-5 py-3 text-sm font-semibold text-white"><MessageSquare className="h-4 w-4" />{k.message[1]}</Link>}
        </section>
      )}

      <section className="mt-6 space-y-2">
        <h2 className="mb-3 text-xl font-semibold text-indigo-950">Common questions</h2>
        {k.faq.map(([q, a]) => (
          <details key={q} className="group rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-amber-200/70">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold text-indigo-950">{q}<ChevronDown className="h-4 w-4 shrink-0 text-amber-600 transition-transform group-open:rotate-180" /></summary>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{a}</p>
          </details>
        ))}
      </section>

      <section id="delete-account" className={`mt-8 scroll-mt-6 ${CARD}`}>
        <h2 className="flex items-center gap-2 text-xl font-semibold text-indigo-950"><UserX className="h-5 w-5 text-rose-600" />Delete your account</h2>
        <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
          <li>Log in with your mobile number in the app or on this website.</li>
          <li>Open Profile and choose Delete account.</li>
          <li>Type DELETE and press Delete forever.</li>
        </ol>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">{k.erased}</p>
      </section>
    </PublicPage>
  )
}
