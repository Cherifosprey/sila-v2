import { corps, route } from '@/lib/server/portail/api'
import { actionCompte } from '@/lib/server/portail/service'

export const PATCH = route<{ id: string }>(['total_admin'], async ({ req, session, params }) =>
  actionCompte(session, 'agent', params.id, await corps(req)),
)
