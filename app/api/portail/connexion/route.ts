import { adresseIp, corps, routePublique } from '@/lib/server/portail/api'
import { ErreurPortail } from '@/lib/server/portail/regles'
import { connexion } from '@/lib/server/portail/service'
import type { Espace } from '@/lib/portail-types'

const ESPACES: Espace[] = ['sila', 'total', 'agent']

export const POST = routePublique(async (req) => {
  const b = await corps(req)
  const espace = b.espace as Espace
  if (!ESPACES.includes(espace)) throw new ErreurPortail('Espace inconnu.')
  return { redirection: await connexion(espace, b.identifiant, b.motDePasse, adresseIp(req)) }
})
