'use client'

import { useEffect, useState } from 'react'
import { USER_POSITION, type LatLng } from '@/lib/sila-data'

const inConakry = ([lat, lng]: LatLng) => lat > 9.4 && lat < 9.85 && lng > -13.9 && lng < -13.4

export function useLivePosition() {
  const [position, setPosition] = useState<LatLng>(USER_POSITION)
  const [live, setLive] = useState(false)

  useEffect(() => {
    if (!('geolocation' in navigator)) return
    const id = navigator.geolocation.watchPosition(
      (p) => {
        const next: LatLng = [p.coords.latitude, p.coords.longitude]
        // Outside Conakry the demo data would be meaningless, so keep the default position.
        if (!inConakry(next)) return
        setPosition(next)
        setLive(true)
      },
      () => setLive(false),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [])

  return { position, live }
}
