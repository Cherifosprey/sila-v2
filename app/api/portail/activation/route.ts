import { adresseIp, corps, routePublique } from '@/lib/server/portail/api'
import { ErreurPortail } from '@/lib/server/portail/regles'
import { activer } from '@/lib/server/portail/service'

export const POST = routePublique(async (req) => {
  const b = await corps(req)
  if (b.espace !== 'total' && b.espace !== 'agent') throw new ErreurPortail('Espace inconnu.')
  return { redirection: await activer(b.espace, b.identifiant, b.code, b.motDePasse, adresseIp(req)) }
})
