import { avecFlotte, categoriesActives, corps } from '@/lib/server/flotte-api'
import { validerDemande } from '@/lib/server/flotte-regles'

export async function GET() {
  return avecFlotte(async ({ uid, store }) => {
    const [demandes, notifications] = await Promise.all([store.mesDemandes(uid), store.mesNotifications(uid)])
    return { demandes, notifications }
  })()
}

export async function POST(req: Request) {
  return avecFlotte(async ({ uid, store }) => {
    const d = validerDemande(await corps(req), await categoriesActives(store))
    return store.creerDemande(uid, d)
  })()
}
