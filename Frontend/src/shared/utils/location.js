// The device's own location (free, no API key). Every failure says what the person has to do.
export const locationProblem = (error) => {
  if (!window.isSecureContext) return 'Location works only on https or on localhost. An address like 192.168… cannot use it.'
  if (error?.code === 1) return 'Location is blocked for this site. Tap the lock or tune icon left of the address bar, set Location to Allow, then reload.'
  if (error?.code === 2) return 'Your device could not find its location. Turn Location on (Windows: Settings → Privacy & security → Location; phone: quick settings), then try again.'
  if (error?.code === 3) return 'Finding your location took too long. Try again, or mark it on the map.'
  return 'This browser cannot share a location. Mark it on the map.'
}

/** Resolves to [lat, lng], or rejects with a message that can be shown as it is. */
export const currentLocation = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation || !window.isSecureContext) return reject(new Error(locationProblem()))
  navigator.geolocation.getCurrentPosition(
    (p) => resolve([Number(p.coords.latitude.toFixed(6)), Number(p.coords.longitude.toFixed(6))]),
    (e) => reject(new Error(locationProblem(e))),
    { enableHighAccuracy: true, timeout: 15_000 }
  )
})

const KEY = 'as_current_place'
export const savedPlace = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null') } catch { return null } }

/**
 * The street address of a spot, from OpenStreetMap's free lookup (Nominatim, meant for light use).
 * Fields are empty when it cannot be found.
 */
export const addressAt = async (lat, lng) => {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&lat=${lat}&lon=${lng}`, { headers: { 'Accept-Language': 'en' } })
    const a = (await r.json()).address || {}
    return { line: [a.road, a.neighbourhood || a.suburb || a.village].filter(Boolean).join(', '), area: a.neighbourhood || a.suburb || a.road || a.village || '', city: a.city || a.town || a.village || a.county || '', pincode: a.postcode || '' }
  } catch {
    return { line: '', area: '', city: '', pincode: '' }
  }
}

/** The current location with its address; without a name for the spot the person types the address. */
export const currentPlace = async () => {
  const [lat, lng] = await currentLocation()
  const place = { lat, lng, ...(await addressAt(lat, lng)) }
  sessionStorage.setItem(KEY, JSON.stringify(place))
  return place
}
