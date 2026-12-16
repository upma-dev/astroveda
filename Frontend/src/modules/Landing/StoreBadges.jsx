/** Google Play and App Store buttons. Without a link (set in Admin > Global > Landing page) they say "Coming soon". */
const PlayLogo = () => (
  <svg viewBox="0 0 24 24" className="h-7 w-7 shrink-0" aria-hidden>
    <path fill="#00d2ff" d="M3.6 2.3c-.2.2-.3.6-.3 1v17.4c0 .4.1.8.3 1L13.3 12z" />
    <path fill="#ffce00" d="M16.6 15.3 13.3 12l3.3-3.3 4 2.3c1.1.6 1.1 1.4 0 2z" />
    <path fill="#ff3a44" d="M16.6 15.3 13.3 12l-9.7 9.7c.4.4 1 .4 1.700 0z" />
    <path fill="#00f076" d="M16.6 8.7 5.3 2.3c-.7-.4-1.300-.4-1.700 0L13.3 12z" />
  </svg>
)
const AppleLogo = () => (
  <svg viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="currentColor" aria-hidden>
    <path d="M17.05 12.54c-.03-2.7 2.2-4 2.3-4.06-1.25-1.83-3.2-2.08-3.9-2.11-1.66-.17-3.24.98-4.08.98-.84 0-2.14-.96-3.52-.93-1.81.03-3.48 1.05-4.41 2.67-1.88 3.26-.48 8.09 1.35 10.74.9 1.3 1.96 2.75 3.36 2.7 1.35-.05 1.86-.87 3.49-.87s2.09.87 3.52.84c1.45-.02 2.37-1.32 3.26-2.62 1.03-1.5 1.45-2.96 1.47-3.04-.03-.01-2.81-1.08-2.84-4.3ZM14.38 4.62c.74-.9 1.24-2.14 1.1-3.39-1.07.04-2.36.71-3.13 1.61-.69.8-1.29 2.07-1.13 3.29 1.19.09 2.41-.61 3.16-1.51Z" />
  </svg>
)

export default function StoreBadges({ apps }) {
  const badge = (link, Logo, small, name) => {
    const body = (
      <>
        <Logo />
        <span className="text-left leading-tight"><span className="block text-[10px] font-medium uppercase tracking-wide text-white/70">{link ? small : 'Coming soon on'}</span><span className="block text-base font-semibold">{name}</span></span>
      </>
    )
    const look = 'inline-flex items-center gap-2.5 rounded-xl border border-white/25 bg-black px-4 py-2 text-white'
    return link ? <a href={link} target="_blank" rel="noreferrer" className={`${look} transition-transform hover:scale-105`}>{body}</a> : <span className={look}>{body}</span>
  }
  return (
    <>
      {badge(apps?.playStore, PlayLogo, 'Get it on', 'Google Play')}
      {badge(apps?.appStore, AppleLogo, 'Download on the', 'App Store')}
    </>
  )
}
