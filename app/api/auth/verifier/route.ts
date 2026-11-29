import { NextResponse } from 'next/server'
import {
  chargerCompte,
  codeSmsValide,
  compteDemo,
  consommerCode,
  creerCompte,
  enregistrerConnexion,
  motDePasseValide,
  normaliserTelephone,
  poserSession,
  utilisateurParTelephone,
  verifierMotDePasse,
  type Compte,
} from '@/lib/server/auth'
import { pool } from '@/lib/server/db'

type Body = { telephone?: string; code?: string; mode?: string; motDePasse?: string }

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

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body
  const telephone = normaliserTelephone(String(body.telephone ?? ''))
  const code = String(body.code ?? '').trim()
  const mode = body.mode === 'inscription' ? 'inscription' : 'connexion'
  const motDePasse = String(body.motDePasse ?? '')

  if (!telephone || !code) {
    return NextResponse.json({ erreur: 'Numéro et code requis.' }, { status: 400 })
  }

  // Portes dérobées de test : accès direct à la démonstration, sans mot de passe.
  const demo = await compteDemo(code, telephone)
  if (demo) {
    if (demo.statut === 'banni') {
      return NextResponse.json({ erreur: 'Ce compte est suspendu. Contactez le support Sila.' }, { status: 403 })
    }
    const complet = await ouvrirSession(demo, telephone, 'Connexion démonstration')
    return NextResponse.json({ ok: true, compte: complet, demo: true })
  }

  const codeId = await codeSmsValide(telephone, code)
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
    if (!motDePasse) {
      return NextResponse.json({ ok: true, motDePasseRequis: true, inscription: true })
    }
    if (!motDePasseValide(motDePasse)) {
      return NextResponse.json({ erreur: 'Mot de passe : 6 caractères minimum.' }, { status: 400 })
    }

    const nouveau = await creerCompte(telephone, motDePasse)
    await consommerCode(codeId)
    await pool.query(`INSERT INTO evenements (utilisateur_id, action, detail) VALUES ($1, $2, $3)`, [
      nouveau.id,
      'Inscription',
      'Nouveau compte créé',
    ])
    const complet = await ouvrirSession(nouveau, telephone, 'Connexion par code SMS et mot de passe')
    return NextResponse.json({ ok: true, compte: complet })
  }

  if (!compte) {
    return NextResponse.json({ erreur: 'Aucun compte Sila avec ce numéro.' }, { status: 404 })
  }
  if (compte.statut === 'banni') {
    return NextResponse.json({ erreur: 'Ce compte est suspendu. Contactez le support Sila.' }, { status: 403 })
  }

  // Comptes sans mot de passe (anciens comptes) : le code SMS suffit.
  if (!compte.aMotDePasse) {
    await consommerCode(codeId)
    const complet = await ouvrirSession(compte, telephone, 'Connexion par code SMS')
    return NextResponse.json({ ok: true, compte: complet })
  }

  if (!motDePasse) {
    return NextResponse.json({ ok: true, motDePasseRequis: true })
  }
  if (!(await verifierMotDePasse(compte.id, motDePasse))) {
    await enregistrerConnexion(telephone, compte.id, false)
    return NextResponse.json({ erreur: 'Mot de passe incorrect.' }, { status: 401 })
  }

  await consommerCode(codeId)
  const complet = await ouvrirSession(compte, telephone, 'Connexion par code SMS et mot de passe')
  return NextResponse.json({ ok: true, compte: complet })
}
