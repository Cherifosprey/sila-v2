import { avecFlotte } from '@/lib/server/flotte-api'

export async function GET() {
  return avecFlotte(async ({ store }) => ({ entreprises: await store.entreprisesPubliques() }))()
}
