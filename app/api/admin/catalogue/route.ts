import { NextResponse } from 'next/server'
import { corps } from '@/lib/server/flotte-api'
import { ErreurFlotte } from '@/lib/server/flotte-regles'
import { flotteStore, type AdminCatalogue } from '@/lib/server/flotte-store'

// Protégé par proxy.ts (matcher /api/admin/*).

const TYPES = ['marque', 'marque-maj', 'modele', 'modele-maj', 'categorie', 'categorie-maj']

export async function GET() {
  const store = await flotteStore()
  const [catalogue, vue] = await Promise.all([store.catalogue(true), store.adminVueEnsemble()])
  return NextResponse.json({ ...catalogue, ...vue, mode: store.mode }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: Request) {
  try {
    const b = await corps(req)
    if (typeof b.type !== 'string' || !TYPES.includes(b.type)) throw new ErreurFlotte('Opération inconnue.')
    for (const k of ['id', 'marqueId']) if (k in b && !Number.isInteger(b[k])) throw new ErreurFlotte('Identifiant invalide.')
    for (const k of ['actif', 'prioritaire']) if (k in b && typeof b[k] !== 'boolean') throw new ErreurFlotte('Valeur invalide.')
    if ('nom' in b && typeof b.nom !== 'string') throw new ErreurFlotte('Nom invalide.')
    await (await flotteStore()).adminCatalogue(b as unknown as AdminCatalogue)
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof ErreurFlotte) return NextResponse.json({ erreur: e.message }, { status: e.status })
    console.error('[admin catalogue]', e)
    return NextResponse.json({ erreur: 'Erreur serveur.' }, { status: 500 })
  }
}
