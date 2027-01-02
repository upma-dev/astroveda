import { Link } from 'react-router-dom'
import useLegalLinks from '@/shared/hooks/useLegalLinks'
import { cn } from '@/shared/utils/cn'

/** Small row of links to the legal pages, for the bottom of login screens and profile pages. */
export default function LegalLinks({ className, lead }) {
  const links = useLegalLinks().filter((l) => !lead || l.slug !== 'support') // "you agree to …" is not about the contact page
  return (
    <p className={cn('text-center text-xs text-slate-500', className)}>
      {lead && <span>{lead} </span>}
      {links.map((l, i) => (
        <span key={l.slug}>{i > 0 && <span className="mx-1.5 text-slate-300">·</span>}<Link to={l.to} className="font-medium text-indigo-600 hover:underline">{l.title}</Link></span>
      ))}
    </p>
  )
}
