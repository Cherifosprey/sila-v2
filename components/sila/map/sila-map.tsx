'use client'

import dynamic from 'next/dynamic'
import type { SilaMapProps } from './leaflet-map'

export const SilaMap = dynamic<SilaMapProps>(() => import('./leaflet-map'), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-surface" aria-label="Chargement de la carte" />,
})
