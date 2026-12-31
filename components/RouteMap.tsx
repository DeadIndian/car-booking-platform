'use client'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import type { Place } from '@/lib/core'

export function RouteMap({ center, from, to, line }: { center: [number, number]; from: Place | null; to: Place | null; line: [number, number][] | null }) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<any>(null)
  const [L, setL] = useState<any>(null)

  useEffect(() => {
    let dead = false
    import('leaflet').then((m) => {
      if (dead || !el.current) return
      const lib = m.default
      map.current = lib.map(el.current, { zoomControl: false }).setView(center, 11)
      lib.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map.current)
      setL(lib)
    })
    return () => { dead = true; map.current?.remove(); map.current = null }
  }, [])

  useEffect(() => {
    const m = map.current
    if (!L || !m) return
    const layer = L.layerGroup().addTo(m)
    const pts: [number, number][] = []
    for (const [p, color] of [[from, '#0b0b0c'], [to, '#ffb400']] as const) {
      if (!p) continue
      L.circleMarker([p.lat, p.lon], { radius: 8, color: '#fff', weight: 3, fillColor: color, fillOpacity: 1 }).addTo(layer)
      pts.push([p.lat, p.lon])
    }
    if (line) {
      L.polyline(line, { color: '#0b0b0c', weight: 4 }).addTo(layer)
      pts.push(...line)
    }
    const fit = () => {
      m.invalidateSize()
      if (!el.current?.clientHeight) return
      if (pts.length > 1) m.fitBounds(pts, { padding: [32, 32], maxZoom: 14 })
      else m.setView(pts[0] ?? center, pts.length ? 13 : 11)
    }
    fit()
    const watch = new ResizeObserver(() => el.current?.clientHeight && fit())
    watch.observe(el.current!)
    return () => { watch.disconnect(); layer.remove() }
  }, [L, from, to, line, center[0], center[1]])

  return <div ref={el} className="map" />
}
