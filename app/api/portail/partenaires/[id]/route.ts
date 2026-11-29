import { corps, route } from '@/lib/server/portail/api'
import { actionCompte } from '@/lib/server/portail/service'

export const PATCH = route<{ id: string }>(['super_admin'], async ({ req, session, params }) =>
  actionCompte(session, 'total_admin', params.id, await corps(req)),
)
