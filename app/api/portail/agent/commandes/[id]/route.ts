import { corps, route } from '@/lib/server/portail/api'
import { majCommande } from '@/lib/server/portail/service'

export const PATCH = route<{ id: string }>(['agent'], async ({ req, session, params }) =>
  majCommande(session, params.id, await corps(req)),
)
