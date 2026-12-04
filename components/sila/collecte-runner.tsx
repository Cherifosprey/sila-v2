'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { useSila } from '@/components/sila/sila-provider'
import {
  arreterCollecteNative,
  collecteNativeDisponible,
  demarrerCollecteNative,
  ecouterPointsNative,
  pointsEnAttente,
} from '@/components/native/collecte-native'
import {
  calculerTrajet,
  enregistrerTrajet,
  fileAttente,
  filtrerFix,
  rattacher,
  type Fix,
  type PointRattache,
} from '@/lib/sila-collecte'

export type CollecteStats = {
  statut: 'inactive' | 'attente-gps' | 'active' | 'refusee' | 'indisponible'
  points: number
  rejetes: number
  axe: string | null
  trajetsEnAttente: number
  mesuresEnAttente: number
  dernierTrajetKm: number | null
}

const INITIAL: CollecteStats = {
  statut: 'inactive',
  points: 0,
  rejetes: 0,
  axe: null,
  trajetsEnAttente: 0,
  mesuresEnAttente: 0,
  dernierTrajetKm: null,
}

let stats: CollecteStats = INITIAL
const abonnes = new Set<() => void>()

function publier(patch: Partial<CollecteStats>) {
  stats = { ...stats, ...patch }
  abonnes.forEach((fn) => fn())
}

export function useCollecteStats() {
  return useSyncExternalStore(
    (fn) => {
      abonnes.add(fn)
      return () => abonnes.delete(fn)
    },
    () => stats,
    () => INITIAL,
  )
}

/** Monté une seule fois dans le layout : la collecte continue pendant la navigation entre pages. */
export function CollecteRunner() {
  const { jeBouge } = useSila()
  const active = jeBouge.active
  const points = useRef<PointRattache[]>([])

  useEffect(() => {
    const file = fileAttente()
    publier({ trajetsEnAttente: file.trajets, mesuresEnAttente: file.mesures })
  }, [])

  useEffect(() => {
    if (!active) return

    points.current = []
    let dernierFix: Fix | null = null
    let dernierAxe: { axe: string; segment: number } | null = null
    let rejetes = 0
    let wakeLock: WakeLockSentinel | null = null
    publier({ statut: 'attente-gps', points: 0, rejetes: 0, axe: null })

    const terminer = () => {
      if (!points.current.length) return
      const trajet = calculerTrajet(points.current, `tr-${Date.now()}`)
      const resultat = enregistrerTrajet(trajet)
      points.current = []
      const file = fileAttente()
      publier({
        trajetsEnAttente: file.trajets,
        mesuresEnAttente: file.mesures,
        dernierTrajetKm: resultat ? resultat.trajet.distanceKm : null,
      })
    }

    // Même filtrage et même rattachement aux axes, quelle que soit la source.
    const traiter = (fix: Fix) => {
      const rejet = filtrerFix(fix, dernierFix)
      if (rejet === 'trop-rapproche') return
      if (rejet) {
        rejetes += 1
        publier({ rejetes })
        return
      }
      const match = rattacher(fix, dernierAxe)
      dernierFix = fix
      dernierAxe = match ? { axe: match.axe, segment: match.segment } : null
      points.current.push({
        ...fix,
        axe: match?.axe ?? null,
        segment: match?.segment ?? null,
        distanceAxe: match?.distance ?? null,
      })
      publier({ statut: 'active', points: points.current.length, axe: match?.axe ?? null })
    }

    // Application native : service de localisation dédié, actif même en
    // arrière-plan, avec notification permanente. Les points accumulés hors
    // premier plan sont récupérés au retour dans l'application.
    if (collecteNativeDisponible()) {
      void demarrerCollecteNative()
      const retirerEcoute = ecouterPointsNative(traiter)
      const reprendre = () => {
        void pointsEnAttente().then((liste) => liste.forEach((fix) => traiter(fix)))
      }
      reprendre()
      const surVisibilite = () => {
        if (document.visibilityState === 'visible') reprendre()
      }
      document.addEventListener('visibilitychange', surVisibilite)
      window.addEventListener('pagehide', terminer)

      return () => {
        retirerEcoute()
        document.removeEventListener('visibilitychange', surVisibilite)
        window.removeEventListener('pagehide', terminer)
        void arreterCollecteNative()
        terminer()
        publier({ statut: 'inactive', axe: null })
      }
    }

    if (!('geolocation' in navigator)) {
      publier({ statut: 'indisponible' })
      return
    }

    const demanderVeille = async () => {
      try {
        wakeLock = (await navigator.wakeLock?.request('screen')) ?? null
      } catch {
        wakeLock = null
      }
    }
    void demanderVeille()
    const surVisibilite = () => {
      if (document.visibilityState === 'visible') void demanderVeille()
    }
    document.addEventListener('visibilitychange', surVisibilite)
    window.addEventListener('pagehide', terminer)

    const id = navigator.geolocation.watchPosition(
      (p) => {
        traiter({
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          t: p.timestamp,
          precision: p.coords.accuracy,
          vitesse: p.coords.speed,
        })
      },
      (err) => publier({ statut: err.code === err.PERMISSION_DENIED ? 'refusee' : 'attente-gps' }),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    )

    return () => {
      navigator.geolocation.clearWatch(id)
      document.removeEventListener('visibilitychange', surVisibilite)
      window.removeEventListener('pagehide', terminer)
      void wakeLock?.release().catch(() => {})
      terminer()
      publier({ statut: 'inactive', axe: null })
    }
  }, [active])

  return null
}
