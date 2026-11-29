import { avecFlotte, categoriesActives, corps } from '@/lib/server/flotte-api'
import { validerVehicule } from '@/lib/server/flotte-regles'

export async function POST(req: Request) {
  return avecFlotte(async ({ uid, store }) => {
    const id = await store.ajouterVehicule(uid, validerVehicule(await corps(req), await categoriesActives(store)))
    return { id }
  })()
}
