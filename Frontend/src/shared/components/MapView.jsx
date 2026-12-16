import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const INDIA = [22.97, 76.05]

/**
 * A free OpenStreetMap map (no API key).
 * `zones`: [{ name, boundary: [[lat, lng], …] }] drawn as areas (with fewer than 3 points, as dots).
 * `points`: [{ lat, lng, label }] pins. `me`: [lat, lng] of this device. `onPick(lat, lng)` when the map is tapped.
 */
export default function MapView({ zones = [], points = [], me, onPick, className = 'h-64' }) {
  const box = useRef(null)
  const map = useRef(null)
  const layer = useRef(null)
  const fitted = useRef(false)
  const pick = useRef(onPick)
  pick.current = onPick

  useEffect(() => {
    map.current = L.map(box.current).setView(INDIA, 11)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map.current)
    layer.current = L.layerGroup().addTo(map.current)
    map.current.on('click', (e) => pick.current?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))))
    // a map opened inside a dialog learns its size a moment later
    const t = setTimeout(() => map.current?.invalidateSize(), 250)
    return () => { clearTimeout(t); map.current.remove(); map.current = null; fitted.current = false }
  }, [])

  const signature = JSON.stringify([zones.map((z) => z.boundary), points.map((p) => [p.lat, p.lng]), me])
  useEffect(() => {
    if (!map.current) return
    layer.current.clearLayers()
    const shapes = []
    for (const z of zones) {
      const corners = z.boundary || []
      if (corners.length >= 3) shapes.push(L.polygon(corners, { color: '#d97706', weight: 2, fillOpacity: 0.12, interactive: false }).addTo(layer.current))
      if (onPick || corners.length < 3) for (const c of corners) shapes.push(L.circleMarker(c, { radius: 5, color: '#d97706', fillColor: '#fff', fillOpacity: 1, interactive: false }).addTo(layer.current))
    }
    for (const p of points) shapes.push(L.circleMarker([p.lat, p.lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#e11d48', fillOpacity: 1 }).bindTooltip(p.label || '').addTo(layer.current))
    if (me) shapes.push(L.circleMarker(me, { radius: 8, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }).bindTooltip('You').addTo(layer.current))
    // move the view only the first time there is something to show, so the person can pan and draw freely afterwards
    if (fitted.current || !shapes.length) return
    fitted.current = true
    const bounds = L.featureGroup(shapes).getBounds()
    if (bounds.getNorthEast().equals(bounds.getSouthWest())) map.current.setView(bounds.getNorthEast(), onPick && zones.length ? 12 : 15)
    else map.current.fitBounds(bounds, { padding: [16, 16] })
  }, [signature]) // eslint-disable-line react-hooks/exhaustive-deps

  // isolate keeps the map's own layers below dialogs and bars
  return (
    <div className={`isolate w-full overflow-hidden ${className.includes('absolute') ? '' : 'relative'} ${className}`}>
      <div ref={box} className="h-full w-full" />
      {me && <button type="button" onClick={() => map.current?.setView(me, 16)} className="absolute right-2 top-2 z-[1000] rounded-full bg-white px-3 py-2 text-xs font-bold text-blue-700 shadow-md">◎ My location</button>}
    </div>
  )
}
