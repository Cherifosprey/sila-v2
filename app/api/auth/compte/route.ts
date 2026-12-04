import { NextResponse } from 'next/server'
import {
  consommerCode,
  effacerSession,
  identifiantSession,
  utilisateurParId,
  verifierCodeSms,
} from '@/lib/server/auth'
import { supprimerCompte } from '@/lib/server/suppression-compte'

// Suppression définitive du compte connecté.
// Double confirmation : code reçu par SMS (possession du numéro) + mot
// « SUPPRIMER » saisi par la personne. La session est effacée à la fin.

const CONFIRMATION = 'SUPPRIMER'

export async function DELETE(req: Request) {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session expirée.' }, { status: 401 })

  const body = (await req.json().catch(() => ({}))) as { code?: unknown; confirmation?: unknown }
  const code = String(body.code ?? '').trim()
  const confirmation = String(body.confirmation ?? '').trim().toUpperCase()

  if (!code) return NextResponse.json({ erreur: 'Code SMS requis.' }, { status: 400 })
  if (confirmation !== CONFIRMATION) {
    return NextResponse.json({ erreur: `Saisissez « ${CONFIRMATION} » pour confirmer.` }, { status: 400 })
  }

  const compte = await utilisateurParId(id)
  if (!compte) return NextResponse.json({ erreur: 'Compte introuvable.' }, { status: 404 })
  if (compte.role === 'admin') {
    return NextResponse.json({ erreur: 'Un compte administrateur ne peut pas être supprimé ici.' }, { status: 403 })
  }

  const codeId = await verifierCodeSms(compte.telephone, code)
  if (!codeId) return NextResponse.json({ erreur: 'Code incorrect ou expiré.' }, { status: 401 })

  await consommerCode(codeId)
  const resultat = await supprimerCompte(id, 'application')
  if (!resultat.ok) {
    return NextResponse.json({ erreur: 'Suppression impossible.' }, { status: 409 })
  }

  await effacerSession()
  return NextResponse.json({ ok: true, resume: resultat.resume })
}
