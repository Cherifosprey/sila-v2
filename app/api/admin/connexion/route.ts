import { NextResponse } from 'next/server'
import {
  consommerCode,
  enregistrerConnexion,
  envoyerCode,
  normaliserTelephone,
  poserSession,
  utilisateurParTelephone,
  verifierCodeSms,
  verifierMotDePasseAdmin,
} from '@/lib/server/auth'
import { modeIntegration } from '@/lib/server/integrations'
import { ErreurSakitoo } from '@/lib/server/sakitoo'
import { pool } from '@/lib/server/db'

// Accès au back-office : numéro administrateur, puis code OTP vérifié par
// Sakitoo, puis mot de passe administrateur. Les deux facteurs sont
// obligatoires : connaître le numéro et le code de test ne suffit jamais.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { telephone?: string; motDePasse?: string; code?: string }
  const telephone = normaliserTelephone(String(body.telephone ?? ''))
  const motDePasse = String(body.motDePasse ?? '')
  const code = String(body.code ?? '').trim()

  const compte = await utilisateurParTelephone(telephone)
  if (!compte || compte.role !== 'admin') {
    await enregistrerConnexion(telephone, compte?.id ?? null, false)
    return NextResponse.json({ erreur: 'Numéro ou mot de passe incorrect.' }, { status: 401 })
  }

  // Étape 1 : envoi du code par Sakitoo (aucun code local, aucune simulation).
  if (!code) {
    try {
      await envoyerCode(telephone)
      return NextResponse.json({ otpRequis: true, mode: await modeIntegration('sakitoo') })
    } catch (erreur) {
      const message = erreur instanceof Error ? erreur.message : 'Envoi du code impossible.'
      return NextResponse.json({ erreur: message }, { status: erreur instanceof ErreurSakitoo ? erreur.statut : 502 })
    }
  }

  // Étape 2 : le code est vérifié auprès de Sakitoo, puis le mot de passe.
  const codeId = await verifierCodeSms(telephone, code)
  if (!codeId) {
    await enregistrerConnexion(telephone, compte.id, false)
    return NextResponse.json({ erreur: 'Code incorrect ou expiré.' }, { status: 401 })
  }
  if (!(await verifierMotDePasseAdmin(compte.id, motDePasse))) {
    await enregistrerConnexion(telephone, compte.id, false)
    return NextResponse.json({ erreur: 'Numéro ou mot de passe incorrect.' }, { status: 401 })
  }

  await consommerCode(codeId)
  await poserSession(compte.id, 'admin')
  await enregistrerConnexion(telephone, compte.id, true)
  await pool.query(`UPDATE utilisateurs SET derniere_connexion = now() WHERE id = $1`, [compte.id])
  await pool.query(`INSERT INTO evenements (utilisateur_id, action, detail) VALUES ($1, $2, $3)`, [
    compte.id,
    'Connexion admin',
    'Accès au back-office (OTP + mot de passe)',
  ])
  return NextResponse.json({ ok: true })
}
