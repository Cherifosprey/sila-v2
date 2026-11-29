import { corps, route } from '@/lib/server/portail/api'
import { majCarburant } from '@/lib/server/portail/service'

export const POST = route(['agent'], async ({ req, session }) => majCarburant(session, await corps(req)))
