import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { pool } from './db'
import { journaliser, modeIntegration } from './integrations'
import { ErreurSakitoo, cleSakitoo, envoyerOtp, verifierOtp } from './sakitoo'

// Authentification téléphone + code SMS + mot de passe.
// Les codes sont émis et vérifiés par Sakitoo SMS. En mode test, Sakitoo
// n'envoie aucun SMS et accepte uniquement le code 000000 ; en production,
// le vrai code reçu par SMS est vérifié auprès de Sakitoo. Aucun code de
// contournement n'est accepté.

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
  if (!s) throw new Error('SESSION_SECRET manquant : aucune signature de session possible')
  return s
}

const signer = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url')

// Cookie : « id.role.mode.signature ». Le rôle et le mode sont signés pour que
// le proxy puisse garder /admin sans requête base. Une session ouverte en mode
// test n'est pas valable en production, et inversement.
type SessionSignee = { id: string; role: Role; mode: 'test' | 'production' }

function verifierSignature(valeur: string | undefined): SessionSignee | null {
  if (!valeur) return null
  const [id, role, mode, sig] = valeur.split('.')
  if (!id || !role || !mode || !sig) return null
  if (mode !== 'test' && mode !== 'production') return null
  const attendu = Buffer.from(signer(`${id}.${role}.${mode}`))
  const recu = Buffer.from(sig)
  if (attendu.length !== recu.length || !timingSafeEqual(attendu, recu)) return null
  return { id, role: role === 'admin' ? 'admin' : 'utilisateur', mode }
}

/** Session du cookie, valable seulement dans le mode d'intégration courant. */
async function verifier(valeur: string | undefined): Promise<SessionSignee | null> {
  const session = verifierSignature(valeur)
  if (!session) return null
  const mode = await modeIntegration('sakitoo')
  return session.mode === mode ? session : null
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
  const session = await verifier(jar.get(COOKIE_SESSION)?.value)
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
  const mode = await modeIntegration('sakitoo')
  jar.set(COOKIE_SESSION, `${id}.${role}.${mode}.${signer(`${id}.${role}.${mode}`)}`, {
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
  return (await verifier(jar.get(COOKIE_SESSION)?.value))?.id ?? null
}

export async function exigerAdmin() {
  const compte = await lireSession()
  return compte?.role === 'admin' ? compte : null
}

/** Numéros de test autorisés quand l'intégration SMS tourne en mode test. */
export function telephoneDeTest(telephone: string) {
  return TELEPHONES_DEMO.has(telephone) || telephone === TELEPHONE_ADMIN
}

/**
 * Envoie un code par Sakitoo SMS.
 * - Mode test : Sakitoo n'envoie rien et accepte 000000 ; seuls les numéros de
 *   test sont acceptés, les comptes réels restent isolés.
 * - Mode production : vrai SMS, le code n'est jamais renvoyé à l'application.
 * - Sans clé configurée : échec propre, aucun repli local.
 */
export async function envoyerCode(telephone: string) {
  const mode = await modeIntegration('sakitoo')
  const cle = cleSakitoo(mode)

  if (!cle) {
    throw new ErreurSakitoo(
      mode === 'production' ? 'Clé Sakitoo de production absente.' : 'Clé Sakitoo de test absente.',
      'CLE_ABSENTE',
      503,
    )
  }

  const otp = await envoyerOtp({ telephone, reference: `sila-${Date.now()}` })
  await pool.query(
    `INSERT INTO codes_sms (telephone, otp_id, fournisseur, mode, expire_le)
     VALUES ($1, $2, 'sakitoo', $3, now() + ($4 || ' seconds')::interval)`,
    [telephone, otp.otp_id, mode, String(otp.expires_in || 300)],
  )
  await journaliser('sakitoo', 'envoi', 'succes', `Code envoyé (${mode}).`, { test: otp.test })
  // En mode test, Sakitoo accepte le code 000000 ; il reste validé par Sakitoo.
  return { code: mode === 'test' ? '000000' : undefined, mode }
}

/** Vérifie un code sans le consommer (la consommation a lieu après le mot de passe). */
export async function verifierCodeSms(telephone: string, code: string): Promise<string | null> {
  const { rows } = await pool.query<{
    id: string
    otp_id: string | null
    mode: 'test' | 'production' | null
    verifie_le: Date | null
  }>(
    `SELECT id, otp_id, mode, verifie_le FROM codes_sms
     WHERE telephone = $1 AND NOT utilise AND expire_le > now()
     ORDER BY expire_le DESC LIMIT 1`,
    [telephone],
  )
  const ligne = rows[0]
  // Aucun code local : seul un code émis par Sakitoo peut être validé.
  if (!ligne) return null

  // Code déjà prouvé dans sa fenêtre de validité : la connexion se poursuit
  // avec le mot de passe sans redemander le code à Sakitoo (usage unique).
  if (ligne.verifie_le) return ligne.id
  if (!ligne.otp_id) return null

  const resultat = await verifierOtp(ligne.otp_id, code, ligne.mode ?? 'test')
  if (!resultat.valid) {
    await journaliser('sakitoo', 'erreur', 'erreur', `Code refusé : ${resultat.reason ?? 'invalide'}.`, {
      attempts_left: resultat.attempts_left,
    })
    return null
  }
  await pool.query(`UPDATE codes_sms SET verifie_le = now() WHERE id = $1`, [ligne.id])
  return ligne.id
}

export async function consommerCode(id: string) {
  await pool.query(`UPDATE codes_sms SET utilise = true WHERE id = $1`, [id])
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
  // En production, le mot de passe du back-office vient de ADMIN_PASSWORD
  // (secret d'hébergement). Le mot de passe de démonstration semé en base reste
  // réservé aux environnements de test et ne peut jamais ouvrir /admin en ligne.
  if (process.env.NODE_ENV === 'production') {
    const attendu = process.env.ADMIN_PASSWORD
    if (!attendu) return false
    const recu = Buffer.from(motDePasse)
    const reference = Buffer.from(attendu)
    return recu.length === reference.length && timingSafeEqual(recu, reference)
  }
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
