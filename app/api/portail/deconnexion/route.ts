import { routePublique } from '@/lib/server/portail/api'
import { fermerSession } from '@/lib/server/portail/session'

export const POST = routePublique(async () => {
  await fermerSession()
  return { ok: true }
})
