import { avecFlotte, categoriesActives, corps } from '@/lib/server/flotte-api'
import { validerEntreprise } from '@/lib/server/flotte-regles'

export async function GET() {
  return avecFlotte(async ({ uid, store }) => ({ ...(await store.espacePro(uid)), mode: store.mode }))()
}

export async function PUT(req: Request) {
  return avecFlotte(async ({ uid, store }) => {
    await store.enregistrerEntreprise(uid, validerEntreprise(await corps(req), await categoriesActives(store)))
  })()
}
