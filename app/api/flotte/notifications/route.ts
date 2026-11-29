import { avecFlotte, corps } from '@/lib/server/flotte-api'

export async function POST(req: Request) {
  return avecFlotte(async ({ uid, store }) => {
    const b = await corps(req)
    await store.marquerLues(uid, b.cote === 'entreprise' ? 'entreprise' : 'client')
  })()
}
