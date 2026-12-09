'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet'
import type { Etat, LatLng } from '@/lib/sila-data'

export type MapLine = { path: LatLng[]; etat: Etat; weight?: number }
export type MapMarker = { position: LatLng; label: string; kind?: 'station' | 'hotel' | 'pharmacie' | 'lieu' | 'pin' }

export type SilaMapProps = {
  center: LatLng
  zoom?: number
  lines?: MapLine[]
  markers?: MapMarker[]
  user?: LatLng
  interactive?: boolean
  fitTo?: LatLng[]
  recenterKey?: number
  follow?: boolean
  pleinEcran?: boolean
}

const ETAT_COLOR: Record<Etat, string> = { fluide: '#16a34a', modere: '#f59e0b', dense: '#e5373a' }
const KIND_COLOR: Record<NonNullable<MapMarker['kind']>, string> = {
  station: '#0066FF',
  hotel: '#07152F',
  pharmacie: '#16a34a',
  lieu: '#f59e0b',
  pin: '#0066FF',
}

const userIcon = L.divIcon({
  className: '',
  html: '<span style="display:block;width:44px;height:44px;border-radius:9999px;background:rgba(0,102,255,.18);display:flex;align-items:center;justify-content:center"><span style="width:16px;height:16px;border-radius:9999px;background:#0066FF;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)"></span></span>',
  iconSize: [44, 44],
  iconAnchor: [22, 22],
})

function pinIcon(color: string) {
  return L.divIcon({
    className: '',
    html: `<span style="display:block;width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:3px solid #fff;box-shadow:0 4px 10px rgba(7,21,47,.3)"></span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
  })
}

function Controller({ center, zoom, fitTo, recenterKey }: Pick<SilaMapProps, 'center' | 'zoom' | 'fitTo' | 'recenterKey'>) {
  const map = useMap()
  const fitKey = JSON.stringify(fitTo ?? null)
  const [lat, lng] = center
  useEffect(() => {
    const bounds = JSON.parse(fitKey) as LatLng[] | null
    if (bounds && bounds.length > 1) map.fitBounds(L.latLngBounds(bounds), { padding: [28, 28] })
    else map.setView([lat, lng], zoom ?? 13)
  }, [map, lat, lng, zoom, fitKey, recenterKey])
  return null
}

function Follower({ user, recenterKey }: { user: LatLng; recenterKey?: number }) {
  const map = useMap()
  const following = useRef(true)
  const [lat, lng] = user
  useEffect(() => {
    const stop = () => {
      following.current = false
    }
    map.on('dragstart', stop)
    return () => {
      map.off('dragstart', stop)
    }
  }, [map])
  useEffect(() => {
    following.current = true
  }, [recenterKey])
  useEffect(() => {
    if (following.current) map.panTo([lat, lng], { animate: true, duration: 0.6 })
  }, [map, lat, lng, recenterKey])
  return null
}

export default function LeafletMap({ center, zoom = 13, lines = [], markers = [], user, interactive = true, fitTo, recenterKey, follow, pleinEcran = false }: SilaMapProps) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      zoomControl={false}
      attributionControl
      dragging={pleinEcran}
      scrollWheelZoom={pleinEcran}
      doubleClickZoom={pleinEcran}
      touchZoom={pleinEcran}
      boxZoom={pleinEcran}
      keyboard={pleinEcran}
      className="size-full"
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; OpenStreetMap'
      />
      {lines.map((l, i) => (
        <Polyline key={i} positions={l.path} pathOptions={{ color: ETAT_COLOR[l.etat], weight: l.weight ?? 6, opacity: 0.9, lineCap: 'round' }} />
      ))}
      {markers.map((m, i) => (
        <Marker key={i} position={m.position} icon={pinIcon(KIND_COLOR[m.kind ?? 'pin'])} title={m.label}>
          {interactive && <Tooltip direction="top" offset={[0, -24]}>{m.label}</Tooltip>}
        </Marker>
      ))}
      {user && <Marker position={user} icon={userIcon} title="Votre position" />}
      {follow && user ? <Follower user={user} recenterKey={recenterKey} /> : <Controller center={center} zoom={zoom} fitTo={fitTo} recenterKey={recenterKey} />}
    </MapContainer>
  )
}
