// Builds the full colour scales the app's classes use (indigo-50…950, amber-50…700, brand-800/900/950, gold)
// from the one colour per role the admin picks. Values are plain #rrggbb strings.
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const hex = (c) => `#${c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((x, i) => x + (B[i] - x) * t)) }
const white = '#ffffff'
const black = '#000000'

export const indigoScale = (p) => ({ 50: mix(p, white, 0.94), 100: mix(p, white, 0.87), 200: mix(p, white, 0.72), 300: mix(p, white, 0.54), 400: mix(p, white, 0.36), 500: mix(p, white, 0.17), 600: p, 700: mix(p, black, 0.17), 800: mix(p, black, 0.34), 900: mix(p, black, 0.5), 950: mix(p, black, 0.66) })
export const amberScale = (a) => ({ 50: mix(a, white, 0.9), 100: mix(a, white, 0.78), 200: mix(a, white, 0.58), 300: mix(a, white, 0.32), 400: a, 500: mix(a, black, 0.13), 600: mix(a, black, 0.28), 700: mix(a, black, 0.42) })
export const brandScale = (b) => ({ 800: b, 900: mix(b, black, 0.32), 950: mix(b, black, 0.58) })

/** CSS variables for one palette ({ brand, primary, accent }, each optional). Undefined when nothing is overridden. */
export const themeVars = (palette) => {
  if (!palette) return undefined
  const v = {}
  if (palette.primary) for (const [k, c] of Object.entries(indigoScale(palette.primary))) v[`--color-indigo-${k}`] = c
  if (palette.accent) { for (const [k, c] of Object.entries(amberScale(palette.accent))) v[`--color-amber-${k}`] = c; v['--color-gold'] = palette.accent }
  if (palette.brand) for (const [k, c] of Object.entries(brandScale(palette.brand))) v[`--color-brand-${k}`] = c
  return Object.keys(v).length ? v : undefined
}

// The built-in colours (same as shared/styles/global.css). The editor starts from these.
export const DEFAULT_THEME = {
  astrology: { brand: '#1f1855', primary: '#4a3a92', accent: '#f0b440' },
  shop: { brand: '#6b1a37', primary: '#a82447', accent: '#ff9a3d' },
  partner: { brand: '#1f1855', primary: '#4a3a92', accent: '#f0b440' }, // Astrologer & Vendor app
}
