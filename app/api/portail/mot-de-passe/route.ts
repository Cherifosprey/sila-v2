import { corps, route } from '@/lib/server/portail/api'
import { changerMotDePasse } from '@/lib/server/portail/service'

export const POST = route(['total_admin', 'agent'], async ({ req, session }) => {
  const b = await corps(req)
  await changerMotDePasse(session, b.actuel, b.nouveau)
  return { ok: true }
})
