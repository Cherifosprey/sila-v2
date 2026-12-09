import 'server-only'
import { randomUUID } from 'node:crypto'
import { CATALOGUE_INITIAL, CATEGORIES_VEHICULE, trierMarques } from '@/lib/flotte-catalogue'
import type {
  Abonnement,
  ActionClient,
  ActionPro,
  Catalogue,
  Demande,
  Entreprise,
  EntreprisePublique,
  HistoriqueEntree,
  NotificationFlotte,
  StatutDemande,
  Vehicule,
} from '@/lib/flotte-types'
import {
  ErreurFlotte,
  messageClient,
  statutApresActionClient,
  statutApresActionPro,
  type EntrepriseSaisie,
  type NouvelleDemande,
  type VehiculeSaisie,
} from './flotte-regles'

export type EspacePro = {
  entreprise: Entreprise | null
  abonnement: Abonnement | null
  demandes: Demande[]
  vehicules: Vehicule[]
  notifications: NotificationFlotte[]
}

export type AdminCatalogue =
  | { type: 'marque'; nom: string; prioritaire?: boolean }
  | { type: 'marque-maj'; id: number; nom?: string; prioritaire?: boolean; actif?: boolean }
  | { type: 'modele'; marqueId: number; nom: string }
  | { type: 'modele-maj'; id: number; nom?: string; actif?: boolean }
  | { type: 'categorie'; nom: string }
  | { type: 'categorie-maj'; id: number; nom?: string; actif?: boolean }

export interface FlotteStore {
  mode: 'postgres' | 'memoire'
  catalogue(admin?: boolean): Promise<Catalogue>
  entreprisesPubliques(): Promise<EntreprisePublique[]>
  creerDemande(uid: string, d: NouvelleDemande): Promise<{ id: string; destinataires: number }>
  mesDemandes(uid: string): Promise<Demande[]>
  maDemande(uid: string, id: string): Promise<{ demande: Demande; historique: HistoriqueEntree[] } | null>
  actionClient(uid: string, id: string, a: ActionClient): Promise<void>
  mesNotifications(uid: string): Promise<NotificationFlotte[]>
  marquerLues(uid: string, cote: 'client' | 'entreprise'): Promise<void>
  espacePro(uid: string): Promise<EspacePro>
  enregistrerEntreprise(uid: string, e: EntrepriseSaisie): Promise<void>
  activerAbonnement(uid: string, jours: number, reference: string): Promise<void>
  demandePro(uid: string, id: string): Promise<{ demande: Demande; historique: HistoriqueEntree[] } | null>
  actionPro(uid: string, id: string, a: ActionPro): Promise<void>
  ajouterVehicule(uid: string, v: VehiculeSaisie): Promise<string>
  modifierVehicule(uid: string, id: string, v: VehiculeSaisie): Promise<void>
  supprimerVehicule(uid: string, id: string): Promise<void>
  adminCatalogue(op: AdminCatalogue): Promise<void>
  adminVueEnsemble(): Promise<{ entreprises: (Entreprise & { abonnement: Abonnement | null; vehicules: number })[]; demandes: number }>
}

// ------------------------------------------------------------------ Implémentation mémoire
// Utilisée tant que DATABASE_URL n'est pas défini (preview, développement). Les données
// vivent le temps du processus serveur. Mêmes règles que la version PostgreSQL.

type DemandeInterne = Omit<Demande, 'entrepriseNom' | 'entrepriseTelephone' | 'decision'> & {
  clientId: string
  entrepriseId: string | null
  destinataires: Map<string, 'nouvelle' | 'vue' | 'refusee'>
  historique: (HistoriqueEntree & { entrepriseId: string | null })[]
}
type NotifInterne = NotificationFlotte & { type: 'client' | 'entreprise'; destId: string }
type EntrepriseInterne = Entreprise & { proprietaireId: string; abonnement: Abonnement | null }
type VehiculeInterne = Omit<Vehicule, 'marque' | 'modele'> & { entrepriseId: string; supprime: boolean }

type Memoire = {
  categories: { id: number; nom: string; actif: boolean }[]
  marques: { id: number; nom: string; prioritaire: boolean; actif: boolean }[]
  modeles: { id: number; marqueId: number; nom: string; actif: boolean }[]
  entreprises: EntrepriseInterne[]
  vehicules: VehiculeInterne[]
  demandes: DemandeInterne[]
  notifications: NotifInterne[]
  seq: number
}

const g = globalThis as unknown as { __silaFlotte?: Memoire }

// Entreprises fictives pour la preview uniquement (jamais en base PostgreSQL).
function entreprisesExemple(): EntrepriseInterne[] {
  const debut = new Date().toISOString()
  const fin = new Date(Date.now() + 365 * 86_400_000).toISOString()
  const base = { email: '', categories: [] as string[], abonnement: { statut: 'actif' as const, debut, fin, actif: true } }
  return [
    {
      ...base,
      id: '00000000-0000-4000-8000-000000000001',
      proprietaireId: 'exemple-1',
      nom: 'Kaloum Transport (exemple)',
      telephone: '+224 620 00 00 01',
      ville: 'Conakry',
      description: 'Camions plateau et bennes pour matériaux et marchandises en ville.',
      zones: ['Grand Conakry', 'Basse-Guinée'],
      marchandises: [],
    },
    {
      ...base,
      id: '00000000-0000-4000-8000-000000000002',
      proprietaireId: 'exemple-2',
      nom: 'Fouta Logistique (exemple)',
      telephone: '+224 620 00 00 02',
      ville: 'Labé',
      description: 'Liaisons régulières Conakry – Moyenne-Guinée, produits alimentaires et agricoles.',
      zones: ['Grand Conakry', 'Moyenne-Guinée'],
      marchandises: ['Produits alimentaires', 'Produits agricoles'],
    },
    {
      ...base,
      id: '00000000-0000-4000-8000-000000000003',
      proprietaireId: 'exemple-3',
      nom: 'Niger Express Fret (exemple)',
      telephone: '+224 620 00 00 03',
      ville: 'Kankan',
      description: 'Semi-remorques et conteneurs vers la Haute-Guinée et les pays voisins.',
      zones: ['Haute-Guinée', 'Afrique de l’Ouest'],
      marchandises: [],
    },
  ]
}

function memoire(): Memoire {
  if (g.__silaFlotte) return g.__silaFlotte
  let seq = 1
  const marques: Memoire['marques'] = []
  const modeles: Memoire['modeles'] = []
  for (const m of CATALOGUE_INITIAL) {
    const id = seq++
    marques.push({ id, nom: m.nom, prioritaire: m.prioritaire, actif: true })
    for (const nom of m.modeles) modeles.push({ id: seq++, marqueId: id, nom, actif: true })
  }
  g.__silaFlotte = {
    categories: CATEGORIES_VEHICULE.map((nom) => ({ id: seq++, nom, actif: true })),
    marques,
    modeles,
    entreprises: entreprisesExemple(),
    vehicules: [],
    demandes: [],
    notifications: [],
    seq,
  }
  return g.__silaFlotte
}

const now = () => new Date().toISOString()
const actif = (a: Abonnement | null) => !!a && a.statut === 'actif' && new Date(a.fin) > new Date()
const avecActif = (a: Abonnement | null): Abonnement | null => (a ? { ...a, actif: actif(a) } : null)

function versDemande(m: Memoire, d: DemandeInterne, pourEntreprise?: string): Demande {
  const { clientId: _c, entrepriseId, destinataires, historique: _h, ...rest } = d
  const cible = entrepriseId ?? (!pourEntreprise && destinataires.size === 1 ? [...destinataires.keys()][0] : null)
  const e = cible ? m.entreprises.find((x) => x.id === cible) : null
  const telephoneVisible = !pourEntreprise || (entrepriseId === pourEntreprise && (d.statut === 'acceptee' || d.statut === 'terminee'))
  return {
    ...rest,
    telephone: telephoneVisible ? rest.telephone : '',
    entrepriseNom: e?.nom ?? null,
    entrepriseTelephone: e?.telephone ?? null,
    decision: pourEntreprise ? destinataires.get(pourEntreprise) : undefined,
  }
}

function notifier(m: Memoire, type: 'client' | 'entreprise', destId: string, demandeId: string, titre: string, texte: string) {
  m.notifications.unshift({ id: String(m.seq++), type, destId, demandeId, titre, texte, lu: false, createdAt: now() })
}

function monEntreprise(m: Memoire, uid: string) {
  return m.entreprises.find((e) => e.proprietaireId === uid) ?? null
}

function entrepriseActive(m: Memoire, uid: string) {
  const e = monEntreprise(m, uid)
  if (!e) throw new ErreurFlotte('Créez d’abord votre espace Flotte Pro.', 403)
  if (!actif(e.abonnement)) throw new ErreurFlotte('Votre abonnement Flotte Pro n’est pas actif.', 403)
  return e
}

function accessiblePro(d: DemandeInterne, eid: string) {
  return d.destinataires.has(eid) && (d.entrepriseId === null || d.entrepriseId === eid)
}

const memoireStore: FlotteStore = {
  mode: 'memoire',

  async catalogue(admin) {
    const m = memoire()
    const ok = <T extends { actif: boolean }>(x: T) => admin || x.actif
    return {
      categories: m.categories.filter(ok),
      marques: trierMarques(
        m.marques.filter(ok).map((b) => ({
          ...b,
          modeles: m.modeles
            .filter((x) => x.marqueId === b.id && ok(x))
            .sort((a, z) => a.nom.localeCompare(z.nom, 'fr', { numeric: true })),
        })),
      ),
    }
  },

  async entreprisesPubliques() {
    return memoire()
      .entreprises.filter((e) => actif(e.abonnement))
      .map(({ id, nom, telephone, ville, description, zones, marchandises, categories }) => ({ id, nom, telephone, ville, description, zones, marchandises, categories }))
      .sort((a, z) => a.nom.localeCompare(z.nom, 'fr'))
  },

  async creerDemande(uid, { entrepriseCible, ...d }) {
    const m = memoire()
    const id = randomUUID()
    const destinataires = new Map<string, 'nouvelle'>()
    let note: string
    if (entrepriseCible) {
      const cible = m.entreprises.find((e) => e.id === entrepriseCible && actif(e.abonnement) && e.statutVerification === 'validee')
      if (!cible) throw new ErreurFlotte('Cette entreprise ne prend plus de demandes.', 404)
      destinataires.set(cible.id, 'nouvelle')
      note = `Demande envoyée à ${cible.nom}`
    } else {
      for (const e of m.entreprises) {
        if (!actif(e.abonnement) || e.statutVerification !== 'validee') continue
        if (e.zones.length && !e.zones.includes(d.zone)) continue
        if (e.marchandises.length && !e.marchandises.includes(d.categorieMarchandise)) continue
        if (e.categories.length && !e.categories.includes(d.typeVehicule)) continue
        destinataires.set(e.id, 'nouvelle')
      }
      note = `${destinataires.size} professionnel(s) contacté(s)`
    }
    const t = now()
    m.demandes.unshift({
      ...d,
      id,
      clientId: uid,
      statut: 'en-attente',
      tarifGnf: null,
      entrepriseId: null,
      destinataires,
      createdAt: t,
      updatedAt: t,
      historique: [
        { statut: 'en-attente', auteur: 'client', tarifGnf: null, note, createdAt: t, entrepriseId: null },
      ],
    })
    for (const eid of destinataires.keys())
      notifier(m, 'entreprise', eid, id, 'Nouvelle demande de transport', `${d.depart} → ${d.destination} · ${d.categorieMarchandise}`)
    return { id, destinataires: destinataires.size }
  },

  async mesDemandes(uid) {
    const m = memoire()
    return m.demandes.filter((d) => d.clientId === uid).map((d) => versDemande(m, d))
  },

  async maDemande(uid, id) {
    const m = memoire()
    const d = m.demandes.find((x) => x.id === id && x.clientId === uid)
    if (!d) return null
    return { demande: versDemande(m, d), historique: d.historique.map(({ entrepriseId: _e, ...h }) => h) }
  },

  async actionClient(uid, id, a) {
    const m = memoire()
    const d = m.demandes.find((x) => x.id === id && x.clientId === uid)
    if (!d) throw new ErreurFlotte('Demande introuvable.', 404)
    const statut = statutApresActionClient(d.statut, a)
    d.statut = statut
    d.updatedAt = now()
    d.historique.push({ statut, auteur: 'client', tarifGnf: null, note: a.action === 'accepter-offre' ? 'Offre acceptée par le client' : 'Offre refusée par le client', createdAt: d.updatedAt, entrepriseId: null })
    if (d.entrepriseId)
      notifier(m, 'entreprise', d.entrepriseId, d.id, a.action === 'accepter-offre' ? 'Offre acceptée' : 'Offre refusée', `${d.nom} · ${d.depart} → ${d.destination}`)
  },

  async mesNotifications(uid) {
    return memoire()
      .notifications.filter((n) => n.type === 'client' && n.destId === uid)
      .slice(0, 50)
      .map(({ type: _t, destId: _d, ...n }) => n)
  },

  async marquerLues(uid, cote) {
    const m = memoire()
    const destId = cote === 'client' ? uid : monEntreprise(m, uid)?.id
    for (const n of m.notifications) if (n.type === cote && n.destId === destId) n.lu = true
  },

  async espacePro(uid) {
    const m = memoire()
    const e = monEntreprise(m, uid)
    if (!e) return { entreprise: null, abonnement: null, demandes: [], vehicules: [], notifications: [] }
    const { proprietaireId: _p, abonnement, ...entreprise } = e
    const ok = actif(abonnement)
    return {
      entreprise,
      abonnement: avecActif(abonnement),
      demandes: ok ? m.demandes.filter((d) => accessiblePro(d, e.id)).map((d) => versDemande(m, d, e.id)) : [],
      vehicules: m.vehicules
        .filter((v) => v.entrepriseId === e.id && !v.supprime)
        .map(({ entrepriseId: _e, supprime: _s, ...v }) => ({
          ...v,
          marque: m.marques.find((x) => x.id === v.marqueId)?.nom ?? '',
          modele: m.modeles.find((x) => x.id === v.modeleId)?.nom ?? '',
        })),
      notifications: m.notifications
        .filter((n) => n.type === 'entreprise' && n.destId === e.id)
        .slice(0, 50)
        .map(({ type: _t, destId: _d, ...n }) => n),
    }
  },

  async enregistrerEntreprise(uid, saisie) {
    const m = memoire()
    const e = monEntreprise(m, uid)
    const dossier = !!(saisie.responsableNom && saisie.rccm && saisie.nif)
    const statut = dossier ? (actif(e?.abonnement ?? null) ? 'en-attente-verification' : 'en-attente-paiement') : 'inscription-incomplete'
    if (e) Object.assign(e, saisie, { statutVerification: statut })
    else m.entreprises.push({ ...saisie, id: randomUUID(), proprietaireId: uid, abonnement: null, statutVerification: statut })
  },

  async activerAbonnement(uid, jours) {
    const e = monEntreprise(memoire(), uid)
    if (!e) throw new ErreurFlotte('Créez d’abord votre espace Flotte Pro.', 403)
    const debut = actif(e.abonnement) ? new Date(e.abonnement!.fin) : new Date()
    const fin = new Date(debut.getTime() + jours * 86_400_000)
    e.abonnement = { statut: 'actif', debut: e.abonnement && actif(e.abonnement) ? e.abonnement.debut : now(), fin: fin.toISOString(), actif: true }
    if (e.responsableNom && e.rccm && e.nif && e.statutVerification !== 'validee') e.statutVerification = 'en-attente-verification'
  },

  async demandePro(uid, id) {
    const m = memoire()
    const e = entrepriseActive(m, uid)
    const d = m.demandes.find((x) => x.id === id)
    if (!d || !accessiblePro(d, e.id)) return null
    if (d.destinataires.get(e.id) === 'nouvelle') d.destinataires.set(e.id, 'vue')
    if (d.statut === 'en-attente') await memoireStore.actionPro(uid, id, { action: 'recue' })
    return { demande: versDemande(m, d, e.id), historique: d.historique.map(({ entrepriseId: _e, ...h }) => h) }
  },

  async actionPro(uid, id, a) {
    const m = memoire()
    const e = entrepriseActive(m, uid)
    const d = m.demandes.find((x) => x.id === id)
    if (!d || !accessiblePro(d, e.id)) throw new ErreurFlotte('Demande introuvable.', 404)
    const cible = statutApresActionPro(d.statut, a, d.entrepriseId === e.id)
    const t = now()
    if (cible === 'refus-individuel') {
      d.destinataires.set(e.id, 'refusee')
      const tous = [...d.destinataires.values()].every((x) => x === 'refusee')
      if (!tous) return
      d.statut = 'refusee'
    } else {
      if (cible === d.statut && a.action === 'recue') return
      d.statut = cible as StatutDemande
      if (a.action === 'offre') d.tarifGnf = a.tarifGnf
      if (a.action === 'offre' || a.action === 'accepter') d.entrepriseId = e.id
      if (a.action === 'refuser') d.destinataires.set(e.id, 'refusee')
    }
    d.updatedAt = t
    d.historique.push({
      statut: d.statut,
      auteur: 'pro',
      tarifGnf: a.action === 'offre' ? a.tarifGnf : null,
      note: 'note' in a && a.note ? a.note : null,
      createdAt: t,
      entrepriseId: e.id,
    })
    notifier(m, 'client', d.clientId, d.id, `Demande ${d.depart} → ${d.destination}`, messageClient(d.statut, d.tarifGnf))
  },

  async ajouterVehicule(uid, v) {
    const m = memoire()
    const e = entrepriseActive(m, uid)
    verifierModele(m, v)
    if (m.vehicules.some((x) => x.entrepriseId === e.id && !x.supprime && x.immatriculation === v.immatriculation))
      throw new ErreurFlotte('Un véhicule porte déjà cette immatriculation.', 409)
    const id = randomUUID()
    m.vehicules.unshift({ ...v, id, entrepriseId: e.id, supprime: false })
    return id
  },

  async modifierVehicule(uid, id, v) {
    const m = memoire()
    const e = entrepriseActive(m, uid)
    verifierModele(m, v)
    const x = m.vehicules.find((y) => y.id === id && y.entrepriseId === e.id && !y.supprime)
    if (!x) throw new ErreurFlotte('Véhicule introuvable.', 404)
    Object.assign(x, v)
  },

  async supprimerVehicule(uid, id) {
    const m = memoire()
    const e = entrepriseActive(m, uid)
    const x = m.vehicules.find((y) => y.id === id && y.entrepriseId === e.id)
    if (!x) throw new ErreurFlotte('Véhicule introuvable.', 404)
    x.supprime = true
  },

  async adminCatalogue(op) {
    const m = memoire()
    const nomValide = (n: string | undefined) => {
      const s = (n ?? '').trim()
      if (s.length < 1 || s.length > 80) throw new ErreurFlotte('Nom invalide.')
      return s
    }
    switch (op.type) {
      case 'marque': {
        const nom = nomValide(op.nom)
        if (m.marques.some((x) => x.nom.toLowerCase() === nom.toLowerCase())) throw new ErreurFlotte('Cette marque existe déjà.', 409)
        m.marques.push({ id: m.seq++, nom, prioritaire: !!op.prioritaire, actif: true })
        return
      }
      case 'marque-maj': {
        const x = m.marques.find((y) => y.id === op.id)
        if (!x) throw new ErreurFlotte('Marque introuvable.', 404)
        if (op.nom !== undefined) x.nom = nomValide(op.nom)
        if (op.prioritaire !== undefined) x.prioritaire = op.prioritaire
        if (op.actif !== undefined) x.actif = op.actif
        return
      }
      case 'modele': {
        const nom = nomValide(op.nom)
        if (!m.marques.some((x) => x.id === op.marqueId)) throw new ErreurFlotte('Marque introuvable.', 404)
        if (m.modeles.some((x) => x.marqueId === op.marqueId && x.nom.toLowerCase() === nom.toLowerCase()))
          throw new ErreurFlotte('Ce modèle existe déjà.', 409)
        m.modeles.push({ id: m.seq++, marqueId: op.marqueId, nom, actif: true })
        return
      }
      case 'modele-maj': {
        const x = m.modeles.find((y) => y.id === op.id)
        if (!x) throw new ErreurFlotte('Modèle introuvable.', 404)
        if (op.nom !== undefined) x.nom = nomValide(op.nom)
        if (op.actif !== undefined) x.actif = op.actif
        return
      }
      case 'categorie': {
        const nom = nomValide(op.nom)
        if (m.categories.some((x) => x.nom.toLowerCase() === nom.toLowerCase())) throw new ErreurFlotte('Cette catégorie existe déjà.', 409)
        m.categories.push({ id: m.seq++, nom, actif: true })
        return
      }
      case 'categorie-maj': {
        const x = m.categories.find((y) => y.id === op.id)
        if (!x) throw new ErreurFlotte('Catégorie introuvable.', 404)
        if (op.nom !== undefined) x.nom = nomValide(op.nom)
        if (op.actif !== undefined) x.actif = op.actif
        return
      }
    }
  },

  async adminVueEnsemble() {
    const m = memoire()
    return {
      entreprises: m.entreprises.map(({ proprietaireId: _p, abonnement, ...e }) => ({
        ...e,
        abonnement: avecActif(abonnement),
        vehicules: m.vehicules.filter((v) => v.entrepriseId === e.id && !v.supprime).length,
      })),
      demandes: m.demandes.length,
    }
  },
}

function verifierModele(m: Memoire, v: VehiculeSaisie) {
  const modele = m.modeles.find((x) => x.id === v.modeleId && x.actif)
  if (!modele || modele.marqueId !== v.marqueId) throw new ErreurFlotte('Modèle invalide pour cette marque.')
}

// ------------------------------------------------------------------ Sélection
let store: FlotteStore | null = null

export async function flotteStore(): Promise<FlotteStore> {
  if (store) return store
  if (process.env.DATABASE_URL) {
    const { postgresStore } = await import('./flotte-store-pg')
    store = postgresStore
  } else {
    if (process.env.NODE_ENV === 'production' && process.env.FLOTTE_AUTORISER_MEMOIRE !== '1')
      throw new Error('DATABASE_URL manquant : le module Flotte a besoin de PostgreSQL en production.')
    store = memoireStore
  }
  return store
}

// The catalogue is reference data shipped with the code, so it stays readable
// even before PostgreSQL is configured in production.
export async function catalogueStore(): Promise<FlotteStore> {
  return process.env.DATABASE_URL ? flotteStore() : memoireStore
}
