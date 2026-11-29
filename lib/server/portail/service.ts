import 'server-only'
import {
  ACCUEIL_PAR_ROLE,
  ROLE_PAR_ESPACE,
  SUITE_COMMANDE,
  type CodeRemis,
  type Espace,
  type Role,
  type StatutCommande,
} from '@/lib/portail-types'
import {
  DUREE_CODE_MS,
  ErreurPortail,
  effacerEchecs,
  egalConstant,
  email,
  genererCode,
  hacher,
  motDePasse,
  normaliserCode,
  noterEchec,
  telephone,
  texte,
  verifierHash,
  verifierLimite,
} from './regles'
import {
  IDENTIFIANT_TEMPORAIRE,
  MOT_DE_PASSE_TEMPORAIRE,
  accesTemporaireActif,
  contexte,
  estCompteTemporaire,
  ouvrirSession,
  publique,
  superAdmin,
  superAdminIdentifiant,
  superAdminMotDePasse,
  type Session,
} from './session'
import { portailStore, type CompteInterne, type Contexte } from './store'

const SYSTEME: Contexte = { compteId: 'systeme', role: 'systeme', stationId: null }

async function journal(
  ctx: Contexte,
  acteur: { id: string; identifiant: string; role: Role },
  action: string,
  cible = '',
  stationId: string | null = null,
) {
  const store = await portailStore()
  await store.journaliser(ctx, {
    acteurId: acteur.id,
    acteur: acteur.identifiant,
    role: acteur.role,
    action,
    cible,
    stationId,
  })
}

async function nouveauCode(identifiant: string): Promise<{ remis: CodeRemis; hash: string; expire: string }> {
  const code = genererCode()
  const expire = new Date(Date.now() + DUREE_CODE_MS).toISOString()
  return { remis: { identifiant, code, expireLe: expire }, hash: await hacher(normaliserCode(code)), expire }
}

/** Compte provisoire d'un espace, créé au premier usage (actif, mot de passe 123456, station rattachée pour un agent). */
async function compteTemporaire(role: Exclude<Role, 'super_admin'>): Promise<CompteInterne> {
  const store = await portailStore()
  const admin = contexte(superAdmin())
  const existant = (await store.comptes(admin, role)).find(estCompteTemporaire)
  if (existant) {
    if (existant.statut === 'actif' && existant.motDePasseHash) return existant
    return store.majCompte(SYSTEME, existant.id, {
      statut: 'actif',
      motDePasseHash: await hacher(MOT_DE_PASSE_TEMPORAIRE),
      invaliderSessions: true,
    })
  }
  let stationId: string | null = null
  if (role === 'agent') {
    const stations = await store.stations(admin)
    stationId = (stations.find((s) => s.active) ?? stations[0])?.id ?? null
    if (!stationId) throw new ErreurPortail('Aucune station disponible pour le compte provisoire.', 503)
  }
  const code = await nouveauCode('temporaire')
  const cree = await store.creerCompte(admin, {
    role,
    prenom: 'Accès',
    nom: 'Temporaire',
    telephone: '',
    email: '',
    stationId,
    codeHash: code.hash,
    codeExpire: code.expire,
  })
  return store.majCompte(SYSTEME, cree.id, {
    statut: 'actif',
    motDePasseHash: await hacher(MOT_DE_PASSE_TEMPORAIRE),
    codeHash: null,
    codeExpire: null,
  })
}

// ------------------------------------------------------------------ Connexion

export async function connexion(espace: Espace, identifiantBrut: unknown, mdpBrut: unknown, ip: string) {
  const identifiant = texte(identifiantBrut, 'L’identifiant', 60)
  const mdp = typeof mdpBrut === 'string' ? mdpBrut : ''
  const cle = `connexion:${espace}:${identifiant.toUpperCase()}:${ip}`
  verifierLimite(cle)
  const refus = new ErreurPortail('Identifiant ou mot de passe incorrect.', 401)

  const temporaire =
    accesTemporaireActif() &&
    egalConstant(identifiant, IDENTIFIANT_TEMPORAIRE) &&
    egalConstant(mdp, MOT_DE_PASSE_TEMPORAIRE)

  if (espace === 'sila') {
    const attendu = superAdminMotDePasse()
    if (!attendu && !temporaire) throw new ErreurPortail('La connexion Super Admin n’est pas configurée sur ce serveur.', 503)
    const okId = attendu ? egalConstant(identifiant.toLowerCase(), superAdminIdentifiant().toLowerCase()) : false
    const okMdp = attendu ? egalConstant(mdp, attendu) : false
    if (!temporaire && (!okId || !okMdp)) {
      noterEchec(cle)
      throw refus
    }
    effacerEchecs(cle)
    const s = superAdmin()
    await ouvrirSession(s)
    await journal(contexte(s), s, 'Connexion')
    return ACCUEIL_PAR_ROLE.super_admin
  }

  const role = ROLE_PAR_ESPACE[espace]
  const store = await portailStore()
  const c = temporaire
    ? await compteTemporaire(role as Exclude<Role, 'super_admin'>)
    : await store.compteParIdentifiant(SYSTEME, identifiant)
  const ok = temporaire || (await verifierHash(mdp, c?.motDePasseHash ?? null))
  if (!c || c.role !== role || !ok || (estCompteTemporaire(c) && !accesTemporaireActif())) {
    noterEchec(cle)
    if (c && c.role === role) await journal(contexte(c), c, 'Échec de connexion', '', c.stationId)
    throw refus
  }
  if (c.statut === 'suspendu') throw new ErreurPortail('Ce compte est suspendu. Contactez votre administrateur.', 403)
  if (c.statut !== 'actif') throw new ErreurPortail('Activez d’abord votre compte avec votre code d’activation.', 403)

  effacerEchecs(cle)
  await store.noterConnexion(contexte(c), c.id)
  await ouvrirSession(c)
  await journal(contexte(c), c, 'Connexion', '', c.stationId)
  return ACCUEIL_PAR_ROLE[role]
}

/** Activation initiale et récupération d'accès : identifiant + code remis par l'administrateur. */
export async function activer(espace: Espace, identifiantBrut: unknown, codeBrut: unknown, mdpBrut: unknown, ip: string) {
  if (espace === 'sila') throw new ErreurPortail('Le compte Super Admin se gère dans la configuration du serveur.')
  const identifiant = texte(identifiantBrut, 'L’identifiant', 20)
  const code = normaliserCode(texte(codeBrut, 'Le code', 20))
  const nouveau = motDePasse(mdpBrut)
  const cle = `activation:${identifiant.toUpperCase()}:${ip}`
  verifierLimite(cle)

  const role = ROLE_PAR_ESPACE[espace]
  const store = await portailStore()
  const c = await store.compteParIdentifiant(SYSTEME, identifiant)
  const ok = await verifierHash(code, c?.codeHash ?? null)
  const expire = !c?.codeExpire || new Date(c.codeExpire).getTime() < Date.now()
  if (!c || c.role !== role || !ok || expire) {
    noterEchec(cle)
    throw new ErreurPortail('Code invalide ou expiré. Demandez un nouveau code à votre administrateur.', 401)
  }
  if (c.statut === 'suspendu') throw new ErreurPortail('Ce compte est suspendu. Contactez votre administrateur.', 403)

  effacerEchecs(cle)
  const maj = await store.majCompte(SYSTEME, c.id, {
    motDePasseHash: await hacher(nouveau),
    codeHash: null,
    codeExpire: null,
    statut: 'actif',
    invaliderSessions: true,
  })
  await store.noterConnexion(contexte(maj), maj.id)
  await ouvrirSession(maj)
  await journal(contexte(maj), maj, c.motDePasseHash ? 'Accès récupéré avec un code' : 'Compte activé', '', maj.stationId)
  return ACCUEIL_PAR_ROLE[role]
}

export async function changerMotDePasse(s: Session, actuelBrut: unknown, nouveauBrut: unknown) {
  if (s.role === 'super_admin') throw new ErreurPortail('Le mot de passe Super Admin se change dans la configuration du serveur.')
  const nouveau = motDePasse(nouveauBrut)
  const store = await portailStore()
  const c = await store.compte(contexte(s), s.id)
  if (!c || !(await verifierHash(typeof actuelBrut === 'string' ? actuelBrut : '', c.motDePasseHash)))
    throw new ErreurPortail('Mot de passe actuel incorrect.', 401)
  const maj = await store.majCompte(contexte(s), s.id, { motDePasseHash: await hacher(nouveau), invaliderSessions: true })
  await ouvrirSession(maj)
  await journal(contexte(s), s, 'Mot de passe modifié', '', s.stationId)
}

// ------------------------------------------------------------------ Gestion des comptes

type Gere = Exclude<Role, 'super_admin'>
const GESTIONNAIRE: Record<Gere, Role> = { total_admin: 'super_admin', agent: 'total_admin' }

async function compteGere(s: Session, role: Gere, id: string) {
  if (GESTIONNAIRE[role] !== s.role) throw new ErreurPortail('Accès refusé.', 403)
  const store = await portailStore()
  const c = await store.compte(contexte(s), id)
  if (!c || c.role !== role) throw new ErreurPortail('Compte introuvable.', 404)
  return c
}

async function stationActive(s: Session, id: unknown) {
  const store = await portailStore()
  const st = typeof id === 'string' ? await store.station(contexte(s), id) : null
  if (!st) throw new ErreurPortail('Choisissez une station existante.')
  if (!st.active) throw new ErreurPortail('Cette station est désactivée.')
  return st
}

export async function listerComptes(s: Session, role: Gere) {
  if (GESTIONNAIRE[role] !== s.role) throw new ErreurPortail('Accès refusé.', 403)
  const store = await portailStore()
  return (await store.comptes(contexte(s), role)).map(publique)
}

export async function creerCompte(s: Session, role: Gere, b: Record<string, unknown>) {
  if (GESTIONNAIRE[role] !== s.role) throw new ErreurPortail('Accès refusé.', 403)
  const station = role === 'agent' ? await stationActive(s, b.stationId) : null
  const store = await portailStore()
  const code = await nouveauCode('')
  const c = await store.creerCompte(contexte(s), {
    role,
    prenom: texte(b.prenom, 'Le prénom', 60),
    nom: texte(b.nom, 'Le nom', 60),
    telephone: telephone(b.telephone),
    email: email(b.email, role === 'total_admin'),
    stationId: station?.id ?? null,
    codeHash: code.hash,
    codeExpire: code.expire,
  })
  await journal(contexte(s), s, role === 'agent' ? 'Agent créé' : 'Total Admin invité', c.identifiant, c.stationId)
  return { compte: publique(c), code: { ...code.remis, identifiant: c.identifiant } }
}

export async function actionCompte(s: Session, role: Gere, id: string, b: Record<string, unknown>) {
  const c = await compteGere(s, role, id)
  const store = await portailStore()
  const ctx = contexte(s)
  let code: CodeRemis | null = null
  let maj: CompteInterne

  switch (b.action) {
    case 'suspendre':
      if (c.statut === 'suspendu') throw new ErreurPortail('Ce compte est déjà suspendu.')
      maj = await store.majCompte(ctx, id, { statut: 'suspendu', invaliderSessions: true })
      await journal(ctx, s, 'Compte suspendu', c.identifiant, c.stationId)
      break
    case 'reactiver':
      if (c.statut !== 'suspendu') throw new ErreurPortail('Ce compte n’est pas suspendu.')
      maj = await store.majCompte(ctx, id, { statut: c.motDePasseHash ? 'actif' : 'invite' })
      await journal(ctx, s, 'Compte réactivé', c.identifiant, c.stationId)
      break
    case 'nouveau-code': {
      const n = await nouveauCode(c.identifiant)
      maj = await store.majCompte(ctx, id, { codeHash: n.hash, codeExpire: n.expire, invaliderSessions: true })
      code = n.remis
      await journal(ctx, s, c.motDePasseHash ? 'Code de récupération émis' : 'Nouveau code d’activation émis', c.identifiant, c.stationId)
      break
    }
    case 'affecter': {
      if (role !== 'agent') throw new ErreurPortail('Seuls les agents sont rattachés à une station.')
      const st = await stationActive(s, b.stationId)
      if (st.id === c.stationId) throw new ErreurPortail('L’agent est déjà rattaché à cette station.')
      maj = await store.majCompte(ctx, id, { stationId: st.id, invaliderSessions: true })
      await journal(ctx, s, `Affectation : ${c.stationId ?? '—'} vers ${st.id}`, c.identifiant, st.id)
      break
    }
    default:
      throw new ErreurPortail('Action inconnue.')
  }
  return { compte: publique(maj), code }
}

// ------------------------------------------------------------------ Espace Total

function exigerTotal(s: Session) {
  if (s.role !== 'total_admin') throw new ErreurPortail('Accès refusé.', 403)
}

export async function vueTotal(s: Session) {
  exigerTotal(s)
  const store = await portailStore()
  const ctx = contexte(s)
  const [stations, agents, commandes] = await Promise.all([
    store.stations(ctx),
    store.comptes(ctx, 'agent'),
    store.commandes(ctx, null),
  ])
  return { stations, agents: agents.map(publique), commandes }
}

export async function creerStation(s: Session, b: Record<string, unknown>) {
  exigerTotal(s)
  const store = await portailStore()
  const st = await store.creerStation(contexte(s), {
    nom: texte(b.nom, 'Le nom de la station', 80),
    quartier: texte(b.quartier, 'Le quartier', 60),
    adresse: texte(b.adresse, 'L’adresse', 120, false),
  })
  await journal(contexte(s), s, 'Station créée', st.id, st.id)
  return st
}

export async function majStation(s: Session, id: string, b: Record<string, unknown>) {
  exigerTotal(s)
  const store = await portailStore()
  const avant = await store.station(contexte(s), id)
  if (!avant) throw new ErreurPortail('Station introuvable.', 404)
  if (typeof b.active !== 'boolean') throw new ErreurPortail('Modification invalide.')
  const st = await store.majStation(contexte(s), id, { active: b.active })
  await journal(contexte(s), s, b.active ? 'Station réactivée' : 'Station désactivée', id, id)
  return st
}

export async function journalTotal(s: Session) {
  exigerTotal(s)
  const store = await portailStore()
  return store.journal(contexte(s), { espaceTotal: true, limite: 300 })
}

// ------------------------------------------------------------------ Espace agent

function exigerAgent(s: Session) {
  if (s.role !== 'agent' || !s.stationId) throw new ErreurPortail('Accès refusé.', 403)
  return s.stationId
}

export async function espaceAgent(s: Session) {
  const stationId = exigerAgent(s)
  const store = await portailStore()
  const ctx = contexte(s)
  const [station, commandes, historique] = await Promise.all([
    store.station(ctx, stationId),
    store.commandes(ctx, stationId),
    store.journal(ctx, { acteurId: s.id, limite: 100 }),
  ])
  if (!station) throw new ErreurPortail('Votre station est introuvable. Contactez votre administrateur.', 404)
  return { agent: publique(s), station, commandes, historique }
}

export async function majCarburant(s: Session, b: Record<string, unknown>) {
  const stationId = exigerAgent(s)
  if (b.carburant !== 'essence' && b.carburant !== 'gasoil') throw new ErreurPortail('Carburant inconnu.')
  if (typeof b.disponible !== 'boolean') throw new ErreurPortail('Disponibilité invalide.')
  const store = await portailStore()
  const st = await store.station(contexte(s), stationId)
  if (!st?.active) throw new ErreurPortail('Votre station est désactivée.', 403)
  const maj = await store.majCarburant(contexte(s), stationId, b.carburant, b.disponible, s.identifiant)
  const nom = b.carburant === 'essence' ? 'Essence' : 'Gasoil'
  await journal(contexte(s), s, `${nom} : ${b.disponible ? 'disponible' : 'en rupture'}`, stationId, stationId)
  return maj
}

export async function majCommande(s: Session, id: string, b: Record<string, unknown>) {
  const stationId = exigerAgent(s)
  const store = await portailStore()
  const actuelle = (await store.commandes(contexte(s), stationId)).find((c) => c.id === id)
  if (!actuelle) throw new ErreurPortail('Commande introuvable.', 404)
  const statut = b.statut as StatutCommande
  if (!SUITE_COMMANDE[actuelle.statut].includes(statut)) throw new ErreurPortail('Ce changement de statut n’est pas possible.')
  const maj = await store.majCommande(contexte(s), id, stationId, statut)
  await journal(contexte(s), s, `Commande ${maj.reference} : ${statut.replace('_', ' ')}`, maj.reference, stationId)
  return maj
}

// ------------------------------------------------------------------ Application SILA

export async function disponibilitesPubliques() {
  const store = await portailStore()
  const stations = await store.disponibilites()
  return Object.fromEntries(
    stations.filter((s) => s.osmId && s.majLe).map((s) => [s.osmId!, { essence: s.essence, gasoil: s.gasoil, majLe: s.majLe! }]),
  )
}
