import useAppConfig from '@/modules/auth/useAppConfig'

/** Zodiac-wheel emblem cropped out of /logo.png (the full logo has its title text baked in). */
export function LogoEmblem({ size = 40, className = '' }) {
  // the admin's own logo for this panel (Global > Business & logos), else the built-in emblem
  const { logos = {} } = useAppConfig()
  const path = window.location.pathname
  const own = path.startsWith('/admin') ? logos.admin : /^\/(vendor|astrologer|partner)/.test(path) ? logos.vendor : logos.user
  return (
    <div
      role="img"
      aria-label="Astro Samadhan"
      className={`shrink-0 rounded-xl ring-1 ring-amber-400/40 shadow-lg shadow-black/30 ${className}`}
      style={own
        ? { width: size, height: size, backgroundImage: `url("${own}")`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundColor: '#fff' }
        : { width: size, height: size, backgroundImage: 'url(/logo.png)', backgroundSize: '235%', backgroundPosition: '50% 12%', backgroundColor: '#0b0924' }}
    />
  )
}

export function BrandName({ className = '' }) {
  return (
    <div className={`leading-tight ${className}`}>
      <p translate="no" className="font-[Cormorant_Garamond] text-xl font-bold text-cream">Astro</p>
      <p className="font-[Cormorant_Garamond] text-xl font-bold text-gold">Samadhan</p>
    </div>
  )
}
