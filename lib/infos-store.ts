import 'server-only'
import { createHmac, randomUUID } from 'node:crypto'
import { cookies } from 'next/headers'
import {
  CATEGORIES,
  DUREES,
  PROLONGATION_MINUTES,
  PUBLICATIONS_PAR_HEURE,
  SEUIL_MASQUAGE,
  dureesAutorisees,
  empreinte,
  filtrerPublication,
  type CategorieId,
  type InfoPublique,
  type NouvelleInfo,
} from '@/lib/sila-infos'
import { QUARTIERS_RELIES } from '@/lib/sila-route-planner'

// Stockage provisoire en mémoire, le temps de brancher PostgreSQL.
// Voir db/migrations/001_schema_initial.sql (tables infos, infos_confirmations, infos_signalements) : remplacer les fonctions
// de ce fichier par des requêtes SQL, en gardant les mêmes signatures.

type InfoInterne = {
  id: string
  categorie: CategorieId
  texte: string
  lieu: string
  creeLe: number
  expireLe: number
  dureeMs: number
  auteurHash: string
  confirmePar: Set<string>
  signalePar: Set<string>
  masquee: boolean
}

type Store = { infos: InfoInterne[]; publications: Map<string, number[]> }

const MIN = 60_000
const globalStore = globalThis as unknown as { __silaInfos?: Store }

function graines(): InfoInterne[] {
  const now = Date.now()
  const base = (
    categorie: CategorieId,
    texte: string,
    lieu: string,
    ageMin: number,
    dureeMin: number,
    confirmations: number,
  ): InfoInterne => ({
    id: randomUUID(),
    categorie,
    texte,
    lieu,
    creeLe: now - ageMin * MIN,
    expireLe: now - ageMin * MIN + dureeMin * MIN,
    dureeMs: dureeMin * MIN,
    auteurHash: 'graine',
    confirmePar: new Set(Array.from({ length: confirmations }, (_, i) => `graine-${i}`)),
    signalePar: new Set(),
    masquee: false,
  })
  return [
    base('circulation', 'Circulation très dense en direction de Kaloum, comptez 25 minutes de plus.', 'Madina', 6, 60, 7),
    base('accident', 'Accident léger au niveau du rond-point, une voie est occupée. Prudence.', 'Kagbelen', 14, 90, 4),
    base('travaux', 'Travaux de chaussée sur la voie de droite jusqu’à vendredi. Circulation alternée.', 'Matoto', 55, 4320, 2),
    base('route-bloquee', 'Route coupée après la pluie, passage impossible pour les petits véhicules.', 'Coyah', 95, 360, 5),
    base('evenement', 'Match au stade ce soir, forte affluence attendue autour de 18 h.', 'Kaloum', 140, 720, 1),
    base('local', 'Marché de Madina ouvert normalement ce matin, accès dégagé côté nord.', 'Madina', 190, 1440, 0),
  ]
}

function store(): Store {
  if (!globalStore.__silaInfos) globalStore.__silaInfos = { infos: graines(), publications: new Map() }
  return globalStore.__silaInfos
}

// Identifiant interne sécurisé : un cookie aléatoire, haché avec un secret serveur.
// Il sert uniquement à limiter les abus. Il n'est jamais renvoyé aux clients.
const COOKIE = 'sila_aid'

export async function identifiantInterne() {
  const jar = await cookies()
  let brut = jar.get(COOKIE)?.value
  if (!brut) {
    brut = randomUUID()
    jar.set(COOKIE, brut, { httpOnly: true, secure: true, sameSite: 'none', path: '/', maxAge: 60 * 60 * 24 * 365 })
  }
  const secret = process.env.INFOS_SECRET
    ?? (process.env.NODE_ENV === 'production' ? null : 'sila-infos-secret-de-developpement')
  if (!secret) throw new Error('INFOS_SECRET manquant : definir cette variable en production')
  return createHmac('sha256', secret).update(brut).digest('hex')
}

function enPublic(i: InfoInterne, viewer: string): InfoPublique {
  return {
    id: i.id,
    categorie: i.categorie,
    texte: i.texte,
    lieu: i.lieu,
    creeLe: new Date(i.creeLe).toISOString(),
    expireLe: new Date(i.expireLe).toISOString(),
    confirmations: i.confirmePar.size,
    confirmeParMoi: i.confirmePar.has(viewer),
    signaleParMoi: i.signalePar.has(viewer),
    estMienne: i.auteurHash === viewer,
  }
}

const actives = (s: Store) => s.infos.filter((i) => !i.masquee && i.expireLe > Date.now())

export function lister(viewer: string, cat?: string) {
  const s = store()
  s.infos = s.infos.filter((i) => i.expireLe > Date.now() - 24 * 60 * MIN)
  return actives(s)
    .filter((i) => !cat || i.categorie === cat)
    .sort((a, b) => b.creeLe - a.creeLe)
    .map((i) => enPublic(i, viewer))
}

export type Resultat<T> = { ok: true; data: T } | { ok: false; status: number; erreur: string }

export function publier(viewer: string, entree: Partial<NouvelleInfo>): Resultat<InfoPublique> {
  const cat = CATEGORIES.find((c) => c.id === entree.categorie)
  if (!cat) return { ok: false, status: 422, erreur: 'Choisissez une catégorie.' }
  if (!entree.lieu || !(QUARTIERS_RELIES as readonly string[]).includes(entree.lieu)) {
    return { ok: false, status: 422, erreur: 'Choisissez un quartier dans la liste.' }
  }
  const choix = dureesAutorisees(cat.id).find((d) => d.id === entree.duree) ?? DUREES.find((d) => d.id === cat.dureeDefaut)!
  const verdict = filtrerPublication(String(entree.texte ?? ''))
  if (!verdict.ok) return { ok: false, status: 422, erreur: verdict.raison }

  const s = store()
  const maintenant = Date.now()
  const recentes = (s.publications.get(viewer) ?? []).filter((t) => maintenant - t < 60 * MIN)
  if (recentes.length >= PUBLICATIONS_PAR_HEURE) {
    return { ok: false, status: 429, erreur: 'Vous avez atteint la limite de publications pour cette heure. Réessayez plus tard.' }
  }
  const signature = empreinte(verdict.texte, entree.lieu)
  if (actives(s).some((i) => empreinte(i.texte, i.lieu) === signature)) {
    return { ok: false, status: 409, erreur: 'Cette information est déjà publiée. Confirmez-la plutôt dans le fil.' }
  }

  const info: InfoInterne = {
    id: randomUUID(),
    categorie: cat.id,
    texte: verdict.texte,
    lieu: entree.lieu,
    creeLe: maintenant,
    expireLe: maintenant + choix.minutes * MIN,
    dureeMs: choix.minutes * MIN,
    auteurHash: viewer,
    confirmePar: new Set(),
    signalePar: new Set(),
    masquee: false,
  }
  s.infos.unshift(info)
  s.publications.set(viewer, [...recentes, maintenant])
  return { ok: true, data: enPublic(info, viewer) }
}

export function confirmer(viewer: string, id: string): Resultat<InfoPublique> {
  const info = actives(store()).find((i) => i.id === id)
  if (!info) return { ok: false, status: 404, erreur: 'Cette information n’est plus disponible.' }
  if (info.auteurHash === viewer) return { ok: false, status: 403, erreur: 'Vous ne pouvez pas confirmer votre propre publication.' }
  if (!info.confirmePar.has(viewer)) {
    info.confirmePar.add(viewer)
    info.expireLe = Math.min(info.expireLe + PROLONGATION_MINUTES * MIN, info.creeLe + info.dureeMs * 2)
  }
  return { ok: true, data: enPublic(info, viewer) }
}

export function signaler(viewer: string, id: string): Resultat<{ masquee: boolean }> {
  const info = actives(store()).find((i) => i.id === id)
  if (!info) return { ok: false, status: 404, erreur: 'Cette information n’est plus disponible.' }
  if (info.auteurHash === viewer) return { ok: false, status: 403, erreur: 'Vous ne pouvez pas signaler votre propre publication.' }
  info.signalePar.add(viewer)
  if (info.signalePar.size >= SEUIL_MASQUAGE) info.masquee = true
  return { ok: true, data: { masquee: info.masquee } }
}
