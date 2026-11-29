import { avecFlotte, categoriesActives, corps } from '@/lib/server/flotte-api'
import { validerVehicule } from '@/lib/server/flotte-regles'

type Ctx = { params: Promise<{ id: string }> }

export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params
  return avecFlotte(async ({ uid, store }) => {
    await store.modifierVehicule(uid, id, validerVehicule(await corps(req), await categoriesActives(store)))
  })()
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params
  return avecFlotte(async ({ uid, store }) => {
    await store.supprimerVehicule(uid, id)
  })()
}
