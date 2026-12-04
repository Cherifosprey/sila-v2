import { NextResponse } from 'next/server'
import { consommerCode, envoyerCode, normaliserTelephone, verifierCodeSms } from '@/lib/server/auth'
import { modeIntegration } from '@/lib/server/integrations'
import { ErreurSakitoo } from '@/lib/server/sakitoo'
import {
  codesRecents,
  comptePourSuppression,
  supprimerCompte,
  type ResumeSuppression,
} from '@/lib/server/suppression-compte'

// Page publique de suppression de compte (exigence Google Play).
// Accessible sans session : l'identité est prouvée par un code SMS envoyé au
// numéro du compte, puis par la saisie du mot « SUPPRIMER ».
//
// POST  { telephone }                       → envoie le code
// PUT   { telephone, code, confirmation }   → supprime le compte

const MAX_CODES_10_MIN = 3
const CONFIRMATION = 'SUPPRIMER'

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { telephone?: unknown }
  const telephone = normaliserTelephone(String(body.telephone ?? ''))
  if (telephone.replace(/\D/g, '').length < 8) {
    return NextResponse.json({ erreur: 'Numéro de téléphone invalide.' }, { status: 400 })
  }

  const compte = await comptePourSuppression(telephone)
  // Réponse identique que le compte existe ou non (pas d'énumération de comptes).
  if (!compte) return NextResponse.json({ ok: true, envoye: true })
  if (compte.role === 'admin') {
    return NextResponse.json({ erreur: 'Un compte administrateur ne peut pas être supprimé ici.' }, { status: 403 })
  }
  if ((await codesRecents(telephone)) >= MAX_CODES_10_MIN) {
    return NextResponse.json({ erreur: 'Trop de demandes. Réessayez dans 10 minutes.' }, { status: 429 })
  }

  try {
    const { code } = await envoyerCode(telephone)
    return NextResponse.json({ ok: true, envoye: true, codeSimule: code })
  } catch (erreur) {
    const message = erreur instanceof Error ? erreur.message : 'Envoi du code impossible.'
    return NextResponse.json({ erreur: message }, { status: erreur instanceof ErreurSakitoo ? erreur.statut : 502 })
  }
}

export async function PUT(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    telephone?: unknown
    code?: unknown
    confirmation?: unknown
  }
  const telephone = normaliserTelephone(String(body.telephone ?? ''))
  const code = String(body.code ?? '').trim()
  const confirmation = String(body.confirmation ?? '').trim().toUpperCase()

  if (!telephone || !code) return NextResponse.json({ erreur: 'Numéro et code requis.' }, { status: 400 })
  if (confirmation !== CONFIRMATION) {
    return NextResponse.json({ erreur: `Saisissez « ${CONFIRMATION} » pour confirmer.` }, { status: 400 })
  }

  const compte = await comptePourSuppression(telephone)
  if (!compte) return NextResponse.json({ erreur: 'Code incorrect ou expiré.' }, { status: 401 })

  const codeId = await verifierCodeSms(telephone, code)
  if (!codeId) return NextResponse.json({ erreur: 'Code incorrect ou expiré.' }, { status: 401 })

  await consommerCode(codeId)
  const resultat = await supprimerCompte(compte.id, 'web')
  if (!resultat.ok) {
    return NextResponse.json({ erreur: 'Suppression impossible.' }, { status: 409 })
  }
  const resume: ResumeSuppression = resultat.resume
  const mode = await modeIntegration('sakitoo')
  return NextResponse.json({ ok: true, resume, modeTest: mode === 'test' })
}
