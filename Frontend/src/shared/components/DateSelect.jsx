import useDraft from '@/shared/hooks/useDraft'
import { DigitBox, DigitRow } from './DigitBox'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const pad = (s) => (s ? s.padStart(2, '0') : '')
const iso = (t) => `${t.y}-${pad(t.m)}-${pad(t.d)}`
const today = () => { const n = new Date(); return iso({ y: String(n.getFullYear()), m: String(n.getMonth() + 1), d: String(n.getDate()) }) }

const parse = (v) => {
  const m = /^((?:19|20)\d{2})-(\d{2})-(\d{2})$/.exec(v || '')
  return m ? { y: m[1], m: m[2], d: m[3] } : { y: '', m: '', d: '' }
}

const problem = (t) => {
  if (!t.d && !t.m && !t.y) return ''
  if (t.d && !(t.d >= 1 && t.d <= 31)) return 'The day must be from 1 to 31'
  if (t.m && !(t.m >= 1 && t.m <= 12)) return 'The month must be from 1 to 12'
  if (!t.d || !t.m || !t.y) return 'Enter the day, month and year'
  if (t.y.length < 4) return 'Enter all 4 digits of the year'
  if (t.y < 1900) return 'The year must be 1900 or later'
  if (t.d > new Date(Number(t.y), Number(t.m), 0).getDate()) return 'This month does not have that many days'
  return iso(t) > today() ? 'This date is still to come' : ''
}

/**
 * Date of birth typed as DD MM YYYY on the number keypad (scrolling a list back to the year takes too long on a phone).
 * The value is "YYYY-MM-DD", or '' until the date is complete and real.
 */
export default function DateSelect({ value, onChange, required, className, 'aria-label': label = 'Date of birth' }) {
  const [t, setT, report] = useDraft(value, parse, onChange)
  const set = (k) => (v) => {
    const n = { ...t, [k]: v }
    setT(n)
    report(n.d && !problem(n) ? iso(n) : '')
  }
  const tidy = (k) => () => setT((cur) => ({ ...cur, [k]: pad(cur[k]) }))
  const error = problem(t)
  const hint = t.d && !error ? `${Number(t.d)} ${MONTHS[t.m - 1]} ${t.y}` : ''

  return (
    <DigitRow label={label} error={error} done={t.d.length === 2 && t.m.length === 2 && t.y.length === 4} hint={hint}>
      <DigitBox aria-label="Day" placeholder="DD" max={31} required={required} error={error} className={className} value={t.d} onChange={set('d')} onBlur={tidy('d')} />
      <DigitBox aria-label="Month" placeholder="MM" max={12} required={required} className={className} value={t.m} onChange={set('m')} onBlur={tidy('m')} />
      <DigitBox aria-label="Year" placeholder="YYYY" max={9999} required={required} className={className} value={t.y} onChange={set('y')} />
    </DigitRow>
  )
}
