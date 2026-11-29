import 'server-only'
import { NextResponse } from 'next/server'
import { utilisateurCourant } from './flotte-identite'
import { ErreurFlotte } from './flotte-regles'
import { flotteStore, type FlotteStore } from './flotte-store'

export async function corps(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json()
    return b && typeof b === 'object' ? (b as Record<string, unknown>) : {}
  } catch {
    throw new ErreurFlotte('Requête invalide.')
  }
}

export function avecFlotte(fn: (ctx: { uid: string; store: FlotteStore }) => Promise<unknown>) {
  return async () => {
    try {
      const [uid, store] = await Promise.all([utilisateurCourant(), flotteStore()])
      const data = await fn({ uid, store })
      return NextResponse.json(data ?? { ok: true }, { headers: { 'Cache-Control': 'no-store' } })
    } catch (e) {
      if (e instanceof ErreurFlotte) return NextResponse.json({ erreur: e.message }, { status: e.status })
      console.error('[flotte]', e)
      return NextResponse.json({ erreur: 'Erreur serveur, réessayez.' }, { status: 500 })
    }
  }
}

export async function categoriesActives(store: FlotteStore) {
  return (await store.catalogue()).categories.map((c) => c.nom)
}
