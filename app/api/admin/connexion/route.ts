import { NextResponse } from 'next/server'
import { emettreOtpAdmin, otpAdminDisponible, verifierOtpAdmin } from '@/lib/server/admin-otp'
import {
  enregistrerConnexion,
  normaliserTelephone,
  poserSession,
  utilisateurParTelephone,
  verifierMotDePasseAdmin,
} from '@/lib/server/auth'
import { pool } from '@/lib/server/db'

// Accès au back-office : numéro administrateur + mot de passe.
// Pour le compte administrateur de test, un second facteur simulé côté serveur
// est exigé (hors production et en mode test uniquement). Le mot de passe reste
// obligatoire : le numéro seul ne donne jamais accès.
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
  if (!(await verifierMotDePasseAdmin(compte.id, motDePasse))) {
    await enregistrerConnexion(telephone, compte.id, false)
    return NextResponse.json({ erreur: 'Numéro ou mot de passe incorrect.' }, { status: 401 })
  }

  if (await otpAdminDisponible(telephone)) {
    if (!code) {
      const codeTest = await emettreOtpAdmin(telephone)
      return NextResponse.json({ otpRequis: true, codeTest })
    }
    if (!(await verifierOtpAdmin(telephone, code))) {
      await enregistrerConnexion(telephone, compte.id, false)
      return NextResponse.json({ erreur: 'Code de test incorrect ou expiré.' }, { status: 401 })
    }
  }

  await poserSession(compte.id, 'admin')
  await enregistrerConnexion(telephone, compte.id, true)
  await pool.query(`UPDATE utilisateurs SET derniere_connexion = now() WHERE id = $1`, [compte.id])
  await pool.query(`INSERT INTO evenements (utilisateur_id, action, detail) VALUES ($1, $2, $3)`, [
    compte.id,
    'Connexion admin',
    'Accès au back-office',
  ])
  return NextResponse.json({ ok: true })
}
