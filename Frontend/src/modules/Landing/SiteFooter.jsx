import { Link } from 'react-router-dom'
import { Facebook, Instagram, Mail, MapPin, MessageCircle, Phone, Twitter, Youtube } from 'lucide-react'
import { LogoEmblem } from '@/shared/components/Logo'
import useLegalLinks from '@/shared/hooks/useLegalLinks'
import useAppConfig from '@/modules/auth/useAppConfig'

const SOCIAL = [['instagram', Instagram, 'Instagram'], ['facebook', Facebook, 'Facebook'], ['youtube', Youtube, 'YouTube'], ['x', Twitter, 'X']]

/** Footer of the public website: about text, quick links, legal pages and the contact details the admin set. */
export default function SiteFooter({ footer = {} }) {
  const legal = useLegalLinks()
  const f = footer
  const { business = {} } = useAppConfig() // Global > Business & logos
  // contact details come from Business details unless the landing page has its own
  const phone = f.phone || business.phone
  const email = f.email || business.email
  const address = f.address || business.address
  const wa = f.whatsapp ? `https://wa.me/${f.whatsapp.replace(/\D/g, '')}` : ''
  const contact = [
    phone && [Phone, phone, `tel:${phone.replace(/\s/g, '')}`],
    wa && [MessageCircle, 'WhatsApp us', wa],
    email && [Mail, email, `mailto:${email}`],
    address && [MapPin, address, null],
  ].filter(Boolean)
  const socials = SOCIAL.filter(([k]) => f[k])
  return (
    <footer className="bg-brand-950 text-cream/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Link to="/" className="flex items-center gap-2.5">
            <LogoEmblem size={44} className="!rounded-full" />
            <span className=" text-2xl font-semibold leading-[0.95]"><span className="block text-cream">Astro</span><span className="block text-gold">Samadhan</span></span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-cream/65">{f.about}</p>
          {socials.length > 0 && (
            <div className="mt-5 flex gap-2.5">
              {socials.map(([k, Icon, label]) => <a key={k} href={f[k]} target="_blank" rel="noreferrer" aria-label={label} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-amber-200 transition-colors hover:bg-amber-400 hover:text-indigo-950"><Icon className="h-4 w-4" /></a>)}
            </div>
          )}
        </div>
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">Explore</p>
          <ul className="space-y-2.5 text-sm">
            {[['/user/astrology', 'Astrologers'], ['/user/shop', 'Spiritual store'], ['/user', 'Open the app'], ['/astrologer/login', 'Join as astrologer'], ['/vendor/login', 'Sell as vendor']].map(([to, l]) => <li key={to}><Link to={to} className="transition-colors hover:text-amber-300">{l}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">Legal</p>
          <ul className="space-y-2.5 text-sm">
            {legal.map((l) => <li key={l.slug}><Link to={l.to} className="transition-colors hover:text-amber-300">{l.title}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">Contact</p>
          {contact.length === 0 ? <p className="text-sm text-cream/50">Ask Samadhan AI any question using the chat bubble.</p> : (
            <ul className="space-y-3 text-sm">
              {contact.map(([Icon, text, href]) => (
                <li key={text} className="flex items-start gap-2.5"><Icon className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />{href ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="break-words transition-colors hover:text-amber-300">{text}</a> : <span>{text}</span>}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {business.gstin && (
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-6xl px-5 py-4 text-center text-xs leading-relaxed text-cream/60">{business.name} · GSTIN {business.gstin}</p>
        </div>
      )}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 py-5 text-xs text-cream/50 sm:flex-row">
          <p>© {new Date().getFullYear()} {f.copyright}</p>
          <p>Consult • Explore • Find Your Solution</p>
        </div>
      </div>
    </footer>
  )
}
