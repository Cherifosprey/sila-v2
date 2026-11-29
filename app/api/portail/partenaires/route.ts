import { corps, route } from '@/lib/server/portail/api'
import { creerCompte, listerComptes } from '@/lib/server/portail/service'

export const GET = route(['super_admin'], async ({ session }) => ({ comptes: await listerComptes(session, 'total_admin') }))

export const POST = route(['super_admin'], async ({ req, session }) =>
  creerCompte(session, 'total_admin', await corps(req)),
)
