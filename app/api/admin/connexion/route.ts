import { NextResponse } from 'next/server'
import {
  enregistrerConnexion,
  normaliserTelephone,
  poserSession,
  utilisateurParTelephone,
  verifierMotDePasseAdmin,
} from '@/lib/server/auth'
import { pool } from '@/lib/server/db'

// Accès au back-office : numéro administrateur + mot de passe.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { telephone?: string; motDePasse?: string }
  const telephone = normaliserTelephone(String(body.telephone ?? ''))
  const motDePasse = String(body.motDePasse ?? '')

  const compte = await utilisateurParTelephone(telephone)
  if (!compte || compte.role !== 'admin') {
    await enregistrerConnexion(telephone, compte?.id ?? null, false)
    return NextResponse.json({ erreur: 'Numéro ou mot de passe incorrect.' }, { status: 401 })
  }
  if (!(await verifierMotDePasseAdmin(compte.id, motDePasse))) {
    await enregistrerConnexion(telephone, compte.id, false)
    return NextResponse.json({ erreur: 'Numéro ou mot de passe incorrect.' }, { status: 401 })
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
