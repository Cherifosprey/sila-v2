import { NextResponse } from 'next/server'
import { envoyerCode, identifiantSession, utilisateurParId } from '@/lib/server/auth'
import { ErreurSakitoo } from '@/lib/server/sakitoo'
import { codesRecents } from '@/lib/server/suppression-compte'

// Première étape de la suppression de compte depuis l'application : envoi d'un
// code au numéro du compte connecté. Le code prouve la possession du téléphone.

const MAX_CODES_10_MIN = 3

export async function POST() {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session expirée.' }, { status: 401 })

  const compte = await utilisateurParId(id)
  if (!compte) return NextResponse.json({ erreur: 'Compte introuvable.' }, { status: 404 })
  if (compte.role === 'admin') {
    return NextResponse.json({ erreur: 'Un compte administrateur ne peut pas être supprimé ici.' }, { status: 403 })
  }
  if ((await codesRecents(compte.telephone)) >= MAX_CODES_10_MIN) {
    return NextResponse.json({ erreur: 'Trop de demandes. Réessayez dans 10 minutes.' }, { status: 429 })
  }

  try {
    const { code } = await envoyerCode(compte.telephone)
    return NextResponse.json({ ok: true, codeSimule: code })
  } catch (erreur) {
    const message = erreur instanceof Error ? erreur.message : 'Envoi du code impossible.'
    return NextResponse.json({ erreur: message }, { status: erreur instanceof ErreurSakitoo ? erreur.statut : 502 })
  }
}
