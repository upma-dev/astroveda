/** A North Indian kundli chart: square, diagonals and the inner diamond. */
export default function KundliIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="1.5" />
      <path d="M3 3l18 18M21 3L3 21M12 3l9 9-9 9-9-9z" />
    </svg>
  )
}
