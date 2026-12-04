import { NextResponse } from 'next/server'
import {
  chargerCompte,
  consommerCode,
  creerCompte,
  enregistrerConnexion,
  normaliserTelephone,
  poserSession,
  utilisateurParTelephone,
  verifierCodeSms,
  type Compte,
} from '@/lib/server/auth'
import { pool } from '@/lib/server/db'

type Body = { telephone?: string; code?: string; mode?: string }

async function ouvrirSession(compte: Compte, telephone: string, detail: string) {
  await enregistrerConnexion(telephone, compte.id, true)
  await pool.query(`UPDATE utilisateurs SET derniere_connexion = now() WHERE id = $1`, [compte.id])
  await pool.query(`INSERT INTO evenements (utilisateur_id, action, detail) VALUES ($1, $2, $3)`, [
    compte.id,
    'Connexion',
    detail,
  ])
  await poserSession(compte.id, compte.role)
  return chargerCompte(compte.id)
}

// Connexion et inscription par code SMS uniquement : le code est vérifié par
// Sakitoo, puis la session est ouverte. Aucun mot de passe utilisateur.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body
  const telephone = normaliserTelephone(String(body.telephone ?? ''))
  const code = String(body.code ?? '').trim()
  const mode = body.mode === 'inscription' ? 'inscription' : 'connexion'

  if (!telephone || !code) {
    return NextResponse.json({ erreur: 'Numéro et code requis.' }, { status: 400 })
  }

  const codeId = await verifierCodeSms(telephone, code)
  if (!codeId) {
    const compte = await utilisateurParTelephone(telephone)
    await enregistrerConnexion(telephone, compte?.id ?? null, false)
    return NextResponse.json({ erreur: 'Code incorrect ou expiré. Vérifiez le code reçu.' }, { status: 401 })
  }

  const compte = await utilisateurParTelephone(telephone)

  if (mode === 'inscription') {
    if (compte) {
      return NextResponse.json(
        { erreur: 'Un compte existe déjà avec ce numéro. Connectez-vous.' },
        { status: 409 },
      )
    }
    const nouveau = await creerCompte(telephone)
    await consommerCode(codeId)
    await pool.query(`INSERT INTO evenements (utilisateur_id, action, detail) VALUES ($1, $2, $3)`, [
      nouveau.id,
      'Inscription',
      'Nouveau compte créé',
    ])
    const complet = await ouvrirSession(nouveau, telephone, 'Connexion par code SMS')
    return NextResponse.json({ ok: true, compte: complet })
  }

  if (!compte) {
    return NextResponse.json({ erreur: 'Aucun compte Sila avec ce numéro.' }, { status: 404 })
  }
  if (compte.statut === 'banni') {
    return NextResponse.json({ erreur: 'Ce compte est suspendu. Contactez le support Sila.' }, { status: 403 })
  }

  await consommerCode(codeId)
  const complet = await ouvrirSession(compte, telephone, 'Connexion par code SMS')
  return NextResponse.json({ ok: true, compte: complet })
}
