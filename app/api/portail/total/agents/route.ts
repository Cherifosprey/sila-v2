import { corps, route } from '@/lib/server/portail/api'
import { creerCompte } from '@/lib/server/portail/service'

export const POST = route(['total_admin'], async ({ req, session }) => creerCompte(session, 'agent', await corps(req)))
