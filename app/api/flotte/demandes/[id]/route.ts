import { avecFlotte, corps } from '@/lib/server/flotte-api'
import { ErreurFlotte } from '@/lib/server/flotte-regles'
import type { ActionClient } from '@/lib/flotte-types'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params
  return avecFlotte(async ({ uid, store }) => {
    const r = await store.maDemande(uid, id)
    if (!r) throw new ErreurFlotte('Demande introuvable.', 404)
    return r
  })()
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params
  return avecFlotte(async ({ uid, store }) => {
    const b = await corps(req)
    if (b.action !== 'accepter-offre' && b.action !== 'refuser-offre') throw new ErreurFlotte('Action inconnue.')
    await store.actionClient(uid, id, { action: b.action } as ActionClient)
  })()
}
