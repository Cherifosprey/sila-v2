'use client'

import type { Fix } from '@/lib/sila-collecte'

// Accès au plugin natif de collecte (Android / iOS).
// Sur le web, `window.Capacitor` est absent : toutes les fonctions renvoient
// undefined et le flux navigateur existant reste utilisé.

type Ecouteur = { remove: () => Promise<void> | void }
type PluginCollecte = {
  demarrer?: () => Promise<{ actif: boolean; points: number }>
  arreter?: () => Promise<{ actif: boolean; points: number }>
  etat?: () => Promise<{ actif: boolean; points: number }>
  recupererPoints?: () => Promise<{ points: Record<string, unknown>[] }>
  viderPoints?: () => Promise<{ actif: boolean; points: number }>
  addListener?: (evenement: string, rappel: (donnees: Record<string, unknown>) => void) => Promise<Ecouteur> | Ecouteur
}

type PontNatif = { isNativePlatform?: () => boolean; getPlatform?: () => string; Plugins?: Record<string, unknown> }

const pont = (): PontNatif | undefined => (typeof window === 'undefined' ? undefined : (window as unknown as { Capacitor?: PontNatif }).Capacitor)

function plugin(): PluginCollecte | undefined {
  const p = pont()
  if (!p?.isNativePlatform?.()) return undefined
  return p.Plugins?.Collecte as PluginCollecte | undefined
}

export const collecteNativeDisponible = () => Boolean(plugin()?.demarrer)

export async function demarrerCollecteNative() {
  try {
    return await plugin()?.demarrer?.()
  } catch {
    return undefined
  }
}

export async function arreterCollecteNative() {
  try {
    return await plugin()?.arreter?.()
  } catch {
    return undefined
  }
}

export async function pointsEnAttente(): Promise<Fix[]> {
  try {
    const resultat = await plugin()?.recupererPoints?.()
    return (resultat?.points ?? [])
      .map((p) => ({
        lat: Number(p.lat),
        lng: Number(p.lng),
        t: Number(p.t),
        precision: Number(p.precision),
        vitesse: typeof p.vitesse === 'number' ? p.vitesse : null,
      }))
      .filter((f) => Number.isFinite(f.lat) && Number.isFinite(f.lng) && Number.isFinite(f.t))
  } catch {
    return []
  }
}

export function ecouterPointsNative(rappel: (fix: Fix) => void) {
  const p = plugin()
  if (!p?.addListener) return () => {}
  let ecouteur: Ecouteur | undefined
  void Promise.resolve(
    p.addListener('position', (d) => {
      const lat = Number(d.lat)
      const lng = Number(d.lng)
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
      rappel({
        lat,
        lng,
        t: Number(d.t),
        precision: Number(d.precision),
        vitesse: typeof d.vitesse === 'number' ? d.vitesse : null,
      })
    }),
  )
    .then((e) => {
      ecouteur = e
    })
    .catch(() => {})
  return () => {
    void ecouteur?.remove?.()
  }
}
