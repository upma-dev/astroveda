import { Link } from 'react-router-dom'
import LegalPage from './LegalPage'

const KINDS = [['customer', '/support', 'Customers'], ['vendor', '/support/partner', 'Astrologers & vendors']]

/** /support and /support/partner: help without a login (the app stores ask for such a page). The text is written in Admin > Global > Legal pages. */
export default function SupportPage({ audience = 'customer' }) {
  return (
    <LegalPage slug="support" audience={audience}>
      <nav className="mb-5 flex flex-wrap gap-2">
        {KINDS.map(([id, to, label]) => <Link key={id} to={to} replace aria-current={id === audience ? 'page' : undefined} className={`rounded-full px-4 py-2 text-sm font-semibold ${id === audience ? 'bg-brand-900 text-white' : 'bg-white text-indigo-950 ring-1 ring-amber-300'}`}>{label}</Link>)}
      </nav>
    </LegalPage>
  )
}
