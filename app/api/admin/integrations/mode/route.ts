import { NextResponse } from 'next/server'
import { identiteAdministrateur } from '@/lib/server/admin-acces'
import {
  definirMode,
  journaliser,
  modeIntegration,
  type ModeIntegration,
  type Prestataire,
} from '@/lib/server/integrations'
import { etatIntegrations } from '@/lib/server/integrations-etat'
import { testerConnexionSakitoo } from '@/lib/server/sakitoo'
import { testerConnexionChapchap } from '@/lib/server/chapchap'

export const dynamic = 'force-dynamic'

type Body = { prestataire?: Prestataire; mode?: ModeIntegration; confirmation?: boolean }

// Change le mode d'un prestataire. Exige une confirmation explicite, journalise
// l'opération, et refuse la production tant que la clé de production n'a pas
// été testée avec succès.
export async function POST(req: Request) {
  const identite = await identiteAdministrateur()
  if (!identite) return NextResponse.json({ erreur: 'Accès refusé.' }, { status: 403 })

  const body = (await req.json().catch(() => ({}))) as Body
  const prestataire = body.prestataire
  const mode = body.mode
  if (prestataire !== 'sakitoo' && prestataire !== 'chapchap') {
    return NextResponse.json({ erreur: 'Prestataire inconnu.' }, { status: 400 })
  }
  if (mode !== 'test' && mode !== 'production') {
    return NextResponse.json({ erreur: 'Mode inconnu.' }, { status: 400 })
  }
  if (body.confirmation !== true) {
    return NextResponse.json({ erreur: 'Confirmation requise.' }, { status: 400 })
  }

  const actuel = await modeIntegration(prestataire)
  if (actuel === mode) {
    return NextResponse.json({ ok: true, message: `Déjà en mode ${mode}.`, etat: await etatIntegrations() })
  }

  // Passage en production : la clé de production doit répondre avant d'être activée.
  if (mode === 'production') {
    try {
      if (prestataire === 'sakitoo') {
        const test = await testerConnexionSakitoo('production')
        if (test.typeCle !== 'production') {
          const message = `La clé fournie est une clé ${test.typeCle}, pas une clé de production.`
          await journaliser('sakitoo', 'test', 'erreur', message, { mode: 'production' })
          return NextResponse.json({ ok: false, message, etat: await etatIntegrations() })
        }
        await journaliser('sakitoo', 'test', 'succes', test.message, { mode: 'production', type_cle: test.typeCle })
      } else {
        const test = await testerConnexionChapchap()
        if (!test.ecommerce) {
          const message = 'Le compte Chap Chap Pay renvoyé n’a pas le service E-commerce activé.'
          await journaliser('chapchap', 'test', 'erreur', message, { mode: 'production' })
          return NextResponse.json({ ok: false, message, etat: await etatIntegrations() })
        }
        await journaliser('chapchap', 'test', 'succes', test.message, { mode: 'production' })
      }
    } catch (erreur) {
      const message = erreur instanceof Error ? erreur.message : 'Test de la clé de production impossible.'
      await journaliser(prestataire, 'test', 'erreur', message, { mode: 'production' })
      return NextResponse.json({ ok: false, message, etat: await etatIntegrations() })
    }
  }

  const resultat = await definirMode(prestataire, mode, identite)
  if (!resultat.ok) {
    return NextResponse.json({ ok: false, message: resultat.erreur, etat: await etatIntegrations() })
  }

  return NextResponse.json({
    ok: true,
    message: `Mode ${mode} activé. Les sessions de l’autre mode ont été fermées.`,
    etat: await etatIntegrations(),
  })
}
