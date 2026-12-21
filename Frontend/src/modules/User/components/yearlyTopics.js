import { CalendarRange, CalendarClock, Clock, Timer, Sunrise, Hourglass, Flame, PartyPopper, Gem, ScrollText, FileText, Table2, AlarmClock, Ban, ShieldAlert, SunMoon, MoonStar, CalendarCheck, Snowflake, BookMarked, Sparkles, UserRoundSearch, Scale, Atom, Orbit, Heart, Briefcase, Coins, GraduationCap, BookOpen, Contrast, Hash, HeartHandshake, Baby, Home, FileSignature, Utensils, Ear, Library, CircleDot, Moon, Sun, RotateCcw, Repeat, CalendarDays, Compass } from 'lucide-react'

/** The year shown first: from October people are already looking at the next one. */
export const defaultYear = () => { const d = new Date(); return d.getFullYear() + (d.getMonth() >= 9 ? 1 : 0) }

export const GROUPS = ['All', 'Panchang', 'Reports', 'Rashifal', 'Gochar', 'Muhurat', 'Grahan', 'More']

// input: what the page asks for - 'sign', 'optionalSign', 'dob', 'birth', 'date' (a day and an optional place),
// 'month', 'report' (birth details, no year) or nothing
export const TOPICS = [
  // Panchang
  { key: 'panchang', group: 'Panchang', label: 'Daily Panchang', icon: CalendarDays, input: 'date' },
  { key: 'monthly-panchang', group: 'Panchang', label: 'Monthly Panchang', icon: CalendarRange, input: 'month' },
  { key: 'hindu-calendar', group: 'Panchang', label: 'Hindu Calendar', icon: CalendarCheck, input: 'month' },
  { key: 'vrat', group: 'Panchang', label: 'Annual Vrat', icon: Flame },
  { key: 'tyohar', group: 'Panchang', label: 'Tyohar', icon: PartyPopper },
  { key: 'hora', group: 'Panchang', label: 'Hora', icon: Clock, input: 'date' },
  { key: 'choghadiya', group: 'Panchang', label: 'Choghadiya', icon: Timer, input: 'date' },
  { key: 'do-ghati', group: 'Panchang', label: 'Do Ghati Muhurat', icon: Hourglass, input: 'date' },
  { key: 'rahu-kaal', group: 'Panchang', label: 'Rahu Kaal', icon: AlarmClock, input: 'date' },
  { key: 'panchak', group: 'Panchang', label: 'Panchak', icon: ShieldAlert },
  { key: 'bhadra', group: 'Panchang', label: 'Bhadra', icon: Ban },
  { key: 'muhurat-day', group: 'Panchang', label: 'Shubh Muhurat', icon: Sunrise, input: 'date' },
  { key: 'lagna-table', group: 'Panchang', label: 'Lagna Table', icon: Table2, input: 'date' },
  { key: 'other-calendar', group: 'Panchang', label: 'Other Calendars', icon: CalendarClock, input: 'date' },
  // Reports (from your birth details)
  { key: 'life', group: 'Reports', label: 'Life Report', icon: FileText, input: 'report' },
  { key: 'monthly', group: 'Reports', label: 'Monthly Report', icon: CalendarDays, input: 'report' },
  { key: 'daily', group: 'Reports', label: 'Daily Report', icon: SunMoon, input: 'report' },
  { key: 'annual-report', group: 'Reports', label: 'Annual Report', icon: CalendarCheck, to: '/user/astrology/yearly/varshphal' },
  { key: 'sade-sati', group: 'Reports', label: 'Sade Sati', icon: Orbit, input: 'report' },
  { key: 'lagna', group: 'Reports', label: 'Lagna Prediction', icon: Sparkles, input: 'report' },
  { key: 'mangal-dosh', group: 'Reports', label: 'Mangal Dosh', icon: Flame, input: 'report' },
  { key: 'kaalsarp', group: 'Reports', label: 'Kaalsarp Dosh', icon: ShieldAlert, input: 'report' },
  { key: 'pitra-dosh', group: 'Reports', label: 'Pitra Dosh', icon: Ban, input: 'report' },
  { key: 'chandra-rashi', group: 'Reports', label: 'Moon Sign', icon: MoonStar, input: 'report' },
  { key: 'dasha-report', group: 'Reports', label: 'Dasha Report', icon: ScrollText, input: 'report' },
  { key: 'graha-vichar', group: 'Reports', label: 'Graha Vichar', icon: Atom, input: 'report' },
  { key: 'ratna', group: 'Reports', label: 'Gemstone Report', icon: Gem, input: 'report' },
  { key: 'naamkaran', group: 'Reports', label: 'Name Letters', icon: UserRoundSearch, input: 'report' },
  { key: 'lalkitab-rin', group: 'Reports', label: 'Lal Kitab Rin', icon: BookMarked, input: 'report' },
  { key: 'lalkitab-teva', group: 'Reports', label: 'Lal Kitab Teva', icon: BookOpen, input: 'report' },
  { key: 'lalkitab-upay', group: 'Reports', label: 'Lal Kitab Upay', icon: Snowflake, input: 'report' },
  { key: 'rashifal', group: 'Rashifal', label: 'Rashifal', icon: Scale, input: 'sign' },
  { key: 'love', group: 'Rashifal', label: 'Love Rashifal', icon: Heart, input: 'sign' },
  { key: 'career', group: 'Rashifal', label: 'Career Rashifal', icon: Briefcase, input: 'sign' },
  { key: 'education', group: 'Rashifal', label: 'Education Rashifal', icon: GraduationCap, input: 'sign' },
  { key: 'finance', group: 'Rashifal', label: 'Finance Rashifal', icon: Coins, input: 'sign' },
  { key: 'lalkitab', group: 'Rashifal', label: 'Lal Kitab Rashifal', icon: BookOpen, input: 'sign' },
  { key: 'love-week', group: 'Rashifal', label: 'Weekly Love', icon: Heart, input: 'sign' },
  { key: 'chinese', group: 'Rashifal', label: 'Chinese Rashifal', icon: Contrast, input: 'dob' },
  { key: 'guru', group: 'Gochar', label: 'Guru Gochar', icon: Atom, input: 'optionalSign' },
  { key: 'shani', group: 'Gochar', label: 'Shani Gochar', icon: Orbit, input: 'optionalSign' },
  { key: 'rahu', group: 'Gochar', label: 'Rahu Gochar', icon: CircleDot, input: 'optionalSign' },
  { key: 'ketu', group: 'Gochar', label: 'Ketu Gochar', icon: CircleDot, input: 'optionalSign' },
  { key: 'vakri', group: 'Gochar', label: 'Vakri Planets', icon: RotateCcw },
  { key: 'budh-vakri', group: 'Gochar', label: 'Mercury Vakri', icon: Repeat },
  { key: 'vivah', group: 'Muhurat', label: 'Vivah Muhurat', icon: HeartHandshake },
  { key: 'mundan', group: 'Muhurat', label: 'Mundan Muhurat', icon: Baby },
  { key: 'grihapravesh', group: 'Muhurat', label: 'Griha Pravesh', icon: Home },
  { key: 'namkaran', group: 'Muhurat', label: 'Namkaran Muhurat', icon: FileSignature },
  { key: 'annaprashan', group: 'Muhurat', label: 'Annaprashan', icon: Utensils },
  { key: 'karnavedh', group: 'Muhurat', label: 'Karnavedh', icon: Ear },
  { key: 'vidyarambh', group: 'Muhurat', label: 'Vidyarambh', icon: Library },
  { key: 'chandra-grahan', group: 'Grahan', label: 'Chandra Grahan', icon: Moon },
  { key: 'surya-grahan', group: 'Grahan', label: 'Surya Grahan', icon: Sun },
  { key: 'numerology', group: 'More', label: 'Numerology', icon: Hash, input: 'dob' },
  { key: 'varshphal', group: 'More', label: 'Varshphal', icon: CalendarDays, input: 'birth' },
  { key: 'kp', group: 'More', label: 'KP System', icon: Compass, input: 'birth' },
  { key: 'porutham', group: 'More', label: 'Porutham', icon: HeartHandshake, to: '/user/astrology/kundli-milan' },
]

/**
 * The tiles with what the admin changed on them (Admin > Astrology > Home tiles): a new name, a picture, a different
 * group, or hidden. `cfg` is { [key]: { label, imageUrl, active, group } }.
 */
export const withConfig = (topics, cfg = {}) => topics
  .map((t) => { const c = cfg[t.key]; return c ? { ...t, label: c.label || t.label, imageUrl: c.imageUrl || '', note: c.note || '', extraTitle: c.extraTitle || '', extraText: c.extraText || '', group: GROUPS.includes(c.group) && c.group !== 'All' ? c.group : t.group, hidden: c.active === false } : t })
  .filter((t) => !t.hidden)

/** A to Z by name. */
export const alphabetical = (topics) => [...topics].sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }))
