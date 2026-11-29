'use client'

import { SilaMap } from '@/components/sila/map/sila-map'
import { USER_POSITION, type LatLng } from '@/lib/sila-data'

export function PlaceMap({ position, label, kind }: { position: LatLng; label: string; kind?: 'station' | 'hotel' | 'pharmacie' | 'lieu' }) {
  return <SilaMap center={position} zoom={14} user={USER_POSITION} markers={[{ position, label, kind }]} />
}
