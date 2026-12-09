'use client'

import { SilaMap } from '@/components/sila/map/sila-map'
import { type LatLng } from '@/lib/sila-data'

export function PlaceMap({ position, label, kind }: { position: LatLng; label: string; kind?: 'station' | 'hotel' | 'pharmacie' | 'lieu' }) {
  return <SilaMap center={position} zoom={17} markers={[{ position, label, kind }]} />
}
