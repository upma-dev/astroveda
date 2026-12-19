import { Scale, Atom, Orbit, Heart, Briefcase, Coins, GraduationCap, BookOpen, Contrast, Hash, HeartHandshake, Baby, Home, FileSignature, Utensils, Ear, Library, CircleDot, Moon, Sun, RotateCcw, Repeat, CalendarDays, Compass } from 'lucide-react'

/** The year shown first: from October people are already looking at the next one. */
export const defaultYear = () => { const d = new Date(); return d.getFullYear() + (d.getMonth() >= 9 ? 1 : 0) }

export const GROUPS = ['All', 'Rashifal', 'Gochar', 'Muhurat', 'Grahan', 'More']

// input: what the page asks for - 'sign', 'optionalSign', 'dob', 'birth' or nothing
export const TOPICS = [
  { key: 'rashifal', group: 'Rashifal', label: 'Rashifal', icon: Scale, input: 'sign' },
  { key: 'love', group: 'Rashifal', label: 'Love Rashifal', icon: Heart, input: 'sign' },
  { key: 'career', group: 'Rashifal', label: 'Career Rashifal', icon: Briefcase, input: 'sign' },
  { key: 'education', group: 'Rashifal', label: 'Education Rashifal', icon: GraduationCap, input: 'sign' },
  { key: 'finance', group: 'Rashifal', label: 'Finance Rashifal', icon: Coins, input: 'sign' },
  { key: 'lalkitab', group: 'Rashifal', label: 'Lal Kitab Rashifal', icon: BookOpen, input: 'sign' },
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
