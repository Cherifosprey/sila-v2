import { NextResponse } from 'next/server'
import { envoyerCode, normaliserTelephone, utilisateurParTelephone } from '@/lib/server/auth'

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

  // Envoi SMS simulé : un code aléatoire est renvoyé pour affichage dans l'application.
  const { code } = await envoyerCode(telephone)
  return NextResponse.json({ ok: true, codeSimule: code })
}
