import { NextResponse } from 'next/server'
import { envoyerCode, normaliserTelephone, telephoneDeTest, utilisateurParTelephone } from '@/lib/server/auth'
import { modeIntegration } from '@/lib/server/integrations'
import { ErreurSakitoo } from '@/lib/server/sakitoo'

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { telephone?: string; mode?: string }
  const telephone = normaliserTelephone(String(body.telephone ?? ''))
  const mode = body.mode === 'connexion' ? 'connexion' : 'inscription'

  if (telephone.replace(/\D/g, '').length < 8) {
    return NextResponse.json({ erreur: 'Numéro de téléphone invalide.' }, { status: 400 })
  }

  const compte = await utilisateurParTelephone(telephone)
  if (compte?.statut === 'banni') {
    return NextResponse.json({ erreur: 'Ce compte est suspendu. Contactez le support Sila.' }, { status: 403 })
  }
  if (mode === 'connexion' && !compte) {
    return NextResponse.json({ erreur: 'Aucun compte Sila avec ce numéro.' }, { status: 404 })
  }
  if (mode === 'inscription' && compte) {
    return NextResponse.json(
      { erreur: 'Un compte existe déjà avec ce numéro. Connectez-vous.' },
      { status: 409 },
    )
  }

  // Mode test : Sakitoo n'envoie rien, seuls les comptes de test sont ouverts.
  const environnement = await modeIntegration('sakitoo')
  if (environnement === 'test' && !telephoneDeTest(telephone)) {
    return NextResponse.json(
      {
        erreur:
          'Le service SMS est en mode test : utilisez un numéro de test (620 00 00 01 à 05) ou le compte administrateur.',
      },
      { status: 403 },
    )
  }

  try {
    // En mode test, le code 000000 est renvoyé pour affichage. En production,
    // aucun code n'est renvoyé : seul le SMS le contient.
    const { code } = await envoyerCode(telephone)
    return NextResponse.json({ ok: true, codeSimule: code, mode: environnement })
  } catch (erreur) {
    const message = erreur instanceof Error ? erreur.message : 'Envoi du code impossible.'
    return NextResponse.json({ erreur: message }, { status: erreur instanceof ErreurSakitoo ? erreur.statut : 502 })
  }
}
