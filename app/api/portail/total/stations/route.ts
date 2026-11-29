import { corps, route } from '@/lib/server/portail/api'
import { creerStation } from '@/lib/server/portail/service'

export const POST = route(['total_admin'], async ({ req, session }) => creerStation(session, await corps(req)))
