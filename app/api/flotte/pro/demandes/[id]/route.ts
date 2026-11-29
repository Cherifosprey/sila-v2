import { avecFlotte, corps } from '@/lib/server/flotte-api'
import { ErreurFlotte } from '@/lib/server/flotte-regles'
import type { ActionPro } from '@/lib/flotte-types'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params
  return avecFlotte(async ({ uid, store }) => {
    const r = await store.demandePro(uid, id)
    if (!r) throw new ErreurFlotte('Demande introuvable ou non transmise à votre entreprise.', 404)
    return r
  })()
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params
  return avecFlotte(async ({ uid, store }) => {
    const b = await corps(req)
    const note = typeof b.note === 'string' ? b.note.slice(0, 500) : undefined
    let a: ActionPro
    switch (b.action) {
      case 'traitement':
      case 'accepter':
      case 'terminer':
        a = { action: b.action }
        break
      case 'refuser':
        a = { action: 'refuser', note }
        break
      case 'offre':
        a = { action: 'offre', tarifGnf: Number(b.tarifGnf), note }
        break
      default:
        throw new ErreurFlotte('Action inconnue.')
    }
    await store.actionPro(uid, id, a)
  })()
}
