/** Zodiac-wheel emblem cropped out of /logo.png (the full logo has its title text baked in). */
export function LogoEmblem({ size = 40, className = '' }) {
  return (
    <div
      role="img"
      aria-label="Astrology Samadhan"
      className={`shrink-0 rounded-xl ring-1 ring-amber-400/40 shadow-lg shadow-black/30 ${className}`}
      style={{ width: size, height: size, backgroundImage: 'url(/logo.png)', backgroundSize: '235%', backgroundPosition: '50% 12%', backgroundColor: '#0b0924' }}
    />
  )
}

export function BrandName({ className = '' }) {
  return (
    <div className={`leading-tight ${className}`}>
      <p className="font-[Cormorant_Garamond] text-xl font-bold text-cream">Astrology</p>
      <p className="font-[Cormorant_Garamond] text-xl font-bold text-gold">Samadhan</p>
    </div>
  )
}
