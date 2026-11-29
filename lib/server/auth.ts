import 'server-only'
import { createHash, createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { pool } from './db'

// Authentification téléphone + code SMS + mot de passe.
// L'envoi SMS est simulé tant que le fournisseur n'est pas branché : un code
// aléatoire est généré à chaque demande et renvoyé à l'application pour affichage.
// Le code n'est jamais stocké en clair : seule son empreinte HMAC est conservée.

// Portes dérobées de test : ces codes ne sont jamais générés aléatoirement.
export const CODE_DEMO_UTILISATEUR = '123456'
export const CODE_DEMO_ADMIN = '9999'
export const CODES_DEMO = new Set([CODE_DEMO_UTILISATEUR, CODE_DEMO_ADMIN])
export const TELEPHONE_DEMO = '+224620000001'
export const TELEPHONE_ADMIN = '+224123456789'
const TELEPHONES_DEMO = new Set([
  '+224620000001',
  '+224620000002',
  '+224620000003',
  '+224620000004',
  '+224620000005',
])
export const COOKIE_SESSION = 'sila_session'

export type Offre = 'standard' | 'ultime' | 'pro' | 'data'
export type Role = 'utilisateur' | 'admin'

export type Compte = {
  id: string
  nom: string
  telephone: string
  commune: string | null
  pays: string
  ville: string
  offre: Offre
  role: Role
  statut: string
  aMotDePasse: boolean
  inscritLe: string
  derniereConnexion: string | null
}

export type VehiculeCompte = {
  id: string
  categorie: string
  marque: string
  modele: string
  annee: number | null
  usage: string | null
  couleur: string | null
  immatriculation: string | null
}

type Ligne = {
  id: string
  nom: string
  telephone: string
  commune: string | null
  pays: string
  ville: string
  offre: Offre
  role: Role
  statut: string
  a_mot_de_passe: boolean
  inscrit_le: Date
  derniere_connexion: Date | null
}

const COMPTE_SQL = `SELECT id, nom, telephone, commune, pays, ville, offre, role, statut,
  mot_de_passe_hash IS NOT NULL AS a_mot_de_passe, inscrit_le, derniere_connexion FROM utilisateurs`

function versCompte(l: Ligne): Compte {
  return {
    id: l.id,
    nom: l.nom,
    telephone: l.telephone,
    commune: l.commune,
    pays: l.pays,
    ville: l.ville,
    offre: l.offre,
    role: l.role,
    statut: l.statut,
    aMotDePasse: l.a_mot_de_passe,
    inscritLe: l.inscrit_le.toISOString(),
    derniereConnexion: l.derniere_connexion?.toISOString() ?? null,
  }
}

function secret() {
  const s = process.env.SESSION_SECRET || process.env.SILA_SESSION_SECRET
  if (s) return s
  if (process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET manquant')
  return 'sila-dev-secret-non-utilisable-en-production'
}

const signer = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url')

// Cookie : « id.role.signature ». Le rôle est signé pour que le proxy puisse
// garder /admin sans requête base.
function verifier(valeur: string | undefined): { id: string; role: Role } | null {
  if (!valeur) return null
  const [id, role, sig] = valeur.split('.')
  if (!id || !role || !sig) return null
  const attendu = Buffer.from(signer(`${id}.${role}`))
  const recu = Buffer.from(sig)
  if (attendu.length !== recu.length || !timingSafeEqual(attendu, recu)) return null
  return { id, role: role === 'admin' ? 'admin' : 'utilisateur' }
}

export function normaliserTelephone(valeur: string) {
  const chiffres = (valeur ?? '').replace(/\D/g, '')
  if (!chiffres) return ''
  if (chiffres.startsWith('224')) return `+${chiffres}`
  if (chiffres.length === 9) return `+224${chiffres}`
  return `+${chiffres}`
}

/** Affichage national : +224 620 00 00 01 → « 620 00 00 01 ». */
export function telephoneNational(telephone: string) {
  const chiffres = telephone.replace(/\D/g, '').replace(/^224/, '')
  if (chiffres.length !== 9) return chiffres
  return `${chiffres.slice(0, 3)} ${chiffres.slice(3, 5)} ${chiffres.slice(5, 7)} ${chiffres.slice(7, 9)}`
}

export async function utilisateurParId(id: string): Promise<Compte | null> {
  const { rows } = await pool.query<Ligne>(`${COMPTE_SQL} WHERE id = $1`, [id])
  return rows[0] ? versCompte(rows[0]) : null
}

export async function utilisateurParTelephone(telephone: string): Promise<Compte | null> {
  const { rows } = await pool.query<Ligne>(`${COMPTE_SQL} WHERE telephone = $1`, [telephone])
  return rows[0] ? versCompte(rows[0]) : null
}

/** Session courante (lecture seule, utilisable dans les Server Components). */
export async function lireSession(): Promise<Compte | null> {
  const jar = await cookies()
  const session = verifier(jar.get(COOKIE_SESSION)?.value)
  if (!session) return null
  return utilisateurParId(session.id)
}

// L'aperçu affiche l'application dans une iframe d'une autre origine : hors
// production le cookie doit être SameSite=None pour être conservé. En production
// on garde SameSite=Lax et Secure.
const optionsSession = () =>
  process.env.NODE_ENV === 'production'
    ? ({ httpOnly: true, secure: true, sameSite: 'lax', path: '/' } as const)
    : ({ httpOnly: true, secure: true, sameSite: 'none', path: '/' } as const)

export async function poserSession(id: string, role: Role) {
  const jar = await cookies()
  jar.set(COOKIE_SESSION, `${id}.${role}.${signer(`${id}.${role}`)}`, {
    ...optionsSession(),
    maxAge: 60 * 60 * 24 * 30,
  })
}

export async function effacerSession() {
  ;(await cookies()).delete(COOKIE_SESSION)
}

/** Identifiant de la session, sans requête base. */
export async function identifiantSession() {
  const jar = await cookies()
  return verifier(jar.get(COOKIE_SESSION)?.value)?.id ?? null
}

export async function exigerAdmin() {
  const compte = await lireSession()
  return compte?.role === 'admin' ? compte : null
}

const empreinte = (code: string, telephone: string) =>
  createHash('sha256').update(`${telephone}:${code}:${secret()}`).digest('hex')

/** Code à 6 chiffres, jamais égal à un code de démonstration ni à une suite triviale. */
function genererCode() {
  for (let i = 0; i < 50; i++) {
    const code = String(randomInt(100000, 1000000))
    if (CODES_DEMO.has(code) || /^(\d)\1{5}$/.test(code)) continue
    return code
  }
  return '481205'
}

/**
 * Simule l'envoi d'un SMS : un code aléatoire est enregistré (haché) puis renvoyé
 * à l'appelant pour affichage. Fournisseur réel à brancher : envoyer le code par
 * SMS et ne plus le retourner.
 */
export async function envoyerCode(telephone: string) {
  const code = genererCode()
  await pool.query(
    `INSERT INTO codes_sms (telephone, code_hash, expire_le) VALUES ($1, $2, now() + interval '10 minutes')`,
    [telephone, empreinte(code, telephone)],
  )
  return { code }
}

/** Vérifie un code sans le consommer (la consommation a lieu après le mot de passe). */
export async function codeSmsValide(telephone: string, code: string): Promise<string | null> {
  const { rows } = await pool.query<{ id: string; code_hash: string }>(
    `SELECT id, code_hash FROM codes_sms
     WHERE telephone = $1 AND NOT utilise AND expire_le > now()
     ORDER BY expire_le DESC LIMIT 1`,
    [telephone],
  )
  const ligne = rows[0]
  if (!ligne) return null
  if (ligne.code_hash !== empreinte(code, telephone)) return null
  return ligne.id
}

export async function consommerCode(id: string) {
  await pool.query(`UPDATE codes_sms SET utilise = true WHERE id = $1`, [id])
}

/**
 * Porte dérobée de test : 123456 ouvre un compte de démonstration (celui du
 * numéro s'il fait partie des comptes de test, sinon Mamadou Diallo) et 9999
 * ouvre le compte administrateur, sans mot de passe.
 */
export async function compteDemo(code: string, telephone: string): Promise<Compte | null> {
  if (code === CODE_DEMO_ADMIN) {
    const admin = await utilisateurParTelephone(TELEPHONE_ADMIN)
    return admin?.role === 'admin' ? admin : null
  }
  if (code !== CODE_DEMO_UTILISATEUR) return null
  const duNumero = TELEPHONES_DEMO.has(telephone) ? await utilisateurParTelephone(telephone) : null
  return duNumero ?? utilisateurParTelephone(TELEPHONE_DEMO)
}

export function motDePasseValide(motDePasse: string) {
  return motDePasse.length >= 6 && motDePasse.length <= 72
}

export async function verifierMotDePasse(compteId: string, motDePasse: string) {
  const { rows } = await pool.query(
    `SELECT 1 FROM utilisateurs
     WHERE id = $1 AND mot_de_passe_hash IS NOT NULL
       AND mot_de_passe_hash = crypt($2, mot_de_passe_hash)`,
    [compteId, motDePasse],
  )
  return rows.length > 0
}

export async function enregistrerConnexion(telephone: string, utilisateurId: string | null, reussie: boolean) {
  await pool.query(
    `INSERT INTO connexions (utilisateur_id, telephone, appareil, statut) VALUES ($1, $2, $3, $4)`,
    [utilisateurId, telephone, 'Application web', reussie ? 'reussie' : 'code_invalide'],
  )
}

export async function creerCompte(telephone: string, motDePasse: string): Promise<Compte> {
  const { rows } = await pool.query<Ligne>(
    `INSERT INTO utilisateurs (nom, telephone, pays, ville, offre, role, mot_de_passe_hash)
     VALUES ('', $1, 'Guinée', 'Conakry', 'standard', 'utilisateur', crypt($2, gen_salt('bf')))
     RETURNING id, nom, telephone, commune, pays, ville, offre, role, statut,
       mot_de_passe_hash IS NOT NULL AS a_mot_de_passe, inscrit_le, derniere_connexion`,
    [telephone, motDePasse],
  )
  return versCompte(rows[0])
}

export async function verifierMotDePasseAdmin(compteId: string, motDePasse: string) {
  const { rows } = await pool.query(
    `SELECT 1 FROM utilisateurs
     WHERE id = $1 AND role = 'admin' AND mot_de_passe_hash IS NOT NULL
       AND mot_de_passe_hash = crypt($2, mot_de_passe_hash)`,
    [compteId, motDePasse],
  )
  return rows.length > 0
}

export type CompteComplet = {
  connecte: true
  onboarded: boolean
  utilisateur: Compte
  vehicules: VehiculeCompte[]
  entreprise: string | null
}

/** Compte + données liées, prêt à être envoyé au client. */
export async function chargerCompte(id: string): Promise<CompteComplet | null> {
  const utilisateur = await utilisateurParId(id)
  if (!utilisateur) return null
  const [vehicules, entreprise] = await Promise.all([
    pool.query<VehiculeCompte>(
      `SELECT id, categorie, marque, modele, annee, usage, couleur, immatriculation
       FROM vehicules WHERE utilisateur_id = $1 ORDER BY id`,
      [id],
    ),
    pool.query<{ nom: string }>(`SELECT nom FROM flotte_entreprises WHERE proprietaire_id = $1`, [id]),
  ])
  return {
    connecte: true,
    onboarded: Boolean(utilisateur.nom.trim()),
    utilisateur,
    vehicules: vehicules.rows,
    entreprise: entreprise.rows[0]?.nom ?? null,
  }
}
