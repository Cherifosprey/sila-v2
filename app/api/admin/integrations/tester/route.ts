import { NextResponse } from 'next/server'
import { identiteAdministrateur } from '@/lib/server/admin-acces'
import { journaliser, modeIntegration, type ModeIntegration, type Prestataire } from '@/lib/server/integrations'
import { etatIntegrations } from '@/lib/server/integrations-etat'
import { testerConnexionSakitoo } from '@/lib/server/sakitoo'
import { testerConnexionChapchap } from '@/lib/server/chapchap'

export const dynamic = 'force-dynamic'

type Body = { prestataire?: Prestataire; mode?: ModeIntegration }

// Teste réellement la clé du prestataire (lecture seule, aucun paiement, aucun SMS).
export async function POST(req: Request) {
  if (!(await identiteAdministrateur())) {
    return NextResponse.json({ erreur: 'Accès refusé.' }, { status: 403 })
  }

  const body = (await req.json().catch(() => ({}))) as Body
  const prestataire = body.prestataire
  if (prestataire !== 'sakitoo' && prestataire !== 'chapchap') {
    return NextResponse.json({ erreur: 'Prestataire inconnu.' }, { status: 400 })
  }

  const mode: ModeIntegration = body.mode === 'production' ? 'production' : (await modeIntegration(prestataire))

  try {
    if (prestataire === 'sakitoo') {
      const test = await testerConnexionSakitoo(mode)
      await journaliser('sakitoo', 'test', 'succes', test.message, { mode, type_cle: test.typeCle, scopes: test.scopes })
      return NextResponse.json({ ok: true, message: test.message, mode, etat: await etatIntegrations() })
    }
    const test = await testerConnexionChapchap()
    await journaliser('chapchap', 'test', 'succes', test.message, { mode, compte: test.compte, ecommerce: test.ecommerce })
    return NextResponse.json({ ok: true, message: test.message, mode, etat: await etatIntegrations() })
  } catch (erreur) {
    const message = erreur instanceof Error ? erreur.message : 'Test impossible.'
    await journaliser(prestataire, 'test', 'erreur', message, { mode })
    return NextResponse.json({ ok: false, message, mode, etat: await etatIntegrations() })
  }
}
