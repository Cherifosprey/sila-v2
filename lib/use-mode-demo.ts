'use client'

import { useEffect, useState } from 'react'
import type { ModeDemo } from '@/lib/mode-demo'

/** Lit l'état du mode démonstration décidé par le serveur. */
export function useModeDemo(): ModeDemo & { pret: boolean } {
  const [mode, setMode] = useState<ModeDemo & { pret: boolean }>({ actif: false, otp: 'test', paiement: 'test', pret: false })
  useEffect(() => {
    fetch('/api/demo', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d: ModeDemo) => setMode({ ...d, pret: true }))
      .catch(() => setMode((m) => ({ ...m, pret: true })))
  }, [])
  return mode
}
