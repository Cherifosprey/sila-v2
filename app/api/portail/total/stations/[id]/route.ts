import { corps, route } from '@/lib/server/portail/api'
import { majStation } from '@/lib/server/portail/service'

export const PATCH = route<{ id: string }>(['total_admin'], async ({ req, session, params }) =>
  majStation(session, params.id, await corps(req)),
)
