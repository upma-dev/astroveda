import { ScrollText, Hand, LayoutGrid, Gem, Home, Hash, Briefcase, Heart, HeartPulse, Sparkles, Star } from 'lucide-react'

const ICONS = { horoscope: ScrollText, palmistry: Hand, kundli: LayoutGrid, gemstone: Gem, vastu: Home, numerology: Hash, career: Briefcase, marriage: Heart, health: HeartPulse, tarot: Sparkles }

/** Service tile icon: the image the admin uploads, otherwise the built-in line icon they picked. */
export default function ServiceIcon({ icon, imageUrl, className = 'h-6 w-6' }) {
  if (imageUrl) return <img src={imageUrl} alt="" loading="lazy" className="h-full w-full rounded-xl object-cover" />
  const Icon = ICONS[icon] || Star
  return <Icon className={className} strokeWidth={1.6} />
}
