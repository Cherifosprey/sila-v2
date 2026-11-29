import type { Etat, LatLng } from '@/lib/sila-data'
import { getGroupe, NOEUDS_GPS, TRONCONS, worstEtat, type GroupeId } from '@/lib/sila-network'

/*
 * Usure estimée de la chaussée par type d'axe (1 = revêtement en bon état).
 * Estimation indicative, à remplacer par les relevés terrain.
 */
const USURE_GROUPE: Record<GroupeId, number> = { G2: 1, G3: 1.1, G1: 1.2, G5: 1.3, G4: 1.8 }

// Les arrêts-redémarrages fatiguent freins, embrayage et suspensions.
const USURE_ETAT: Record<Etat, number> = { fluide: 1, modere: 1.3, dense: 1.7 }

type Edge = {
  to: string
  code: string
  groupe: GroupeId
  etat: Etat
  distance: number
  duree: number
  usure: number
  // Courte liaison entre deux carrefours voisins de deux axes différents : jamais affichée comme un axe.
  liaison?: boolean
}

export const QUARTIERS = Object.keys(NOEUDS_GPS).sort((a, b) => a.localeCompare(b, 'fr'))

// Kaloum est une péninsule : on n'y entre que pour s'y rendre ou en partir, jamais pour traverser.
const ZONE_KALOUM = new Set(['Pont du 8 Novembre', 'Tombo / Coronthie', 'Zone Portuaire', 'Boulbinet / Almamya'])

// Deux carrefours d'axes différents à moins de 1 km sont considérés comme reliés (estimation, à confirmer au relevé terrain).
const SEUIL_LIAISON_KM = 1
const SEUIL_VOISIN_KM = 2.5
const VITESSE_LIAISON_KMH = 20

function distanceVolOiseauKm(a: LatLng, b: LatLng) {
  const r = Math.PI / 180
  const dLat = (b[0] - a[0]) * r
  const dLng = (b[1] - a[1]) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

const GRAPH = (() => {
  const g = new Map<string, Edge[]>()
  const groupesDuNoeud = new Map<string, Set<GroupeId>>()
  const add = (from: string, e: Edge) => {
    if (!g.has(from)) g.set(from, [])
    g.get(from)!.push(e)
  }
  for (const t of TRONCONS) {
    const parts = t.points.length - 1
    t.segments.forEach((s, i) => {
      const a = t.points[i]
      const b = t.points[i + 1]
      const base = { code: t.code, groupe: t.groupe, etat: t.etat, distance: t.distance / parts, duree: s.duree, usure: USURE_GROUPE[t.groupe] }
      add(a, { ...base, to: b })
      add(b, { ...base, to: a })
    })
    for (const p of t.points) groupesDuNoeud.set(p, (groupesDuNoeud.get(p) ?? new Set()).add(t.groupe))
  }

  const noeuds = [...groupesDuNoeud.keys()]
  const etrangers = (a: string, b: string) => {
    if (ZONE_KALOUM.has(a) || ZONE_KALOUM.has(b)) return false
    const [ga, gb] = [groupesDuNoeud.get(a)!, groupesDuNoeud.get(b)!]
    return ![...ga].some((x) => x !== 'G5' && gb.has(x))
  }
  const liaisons = new Map<string, { a: string; b: string; d: number }>()
  const lier = (a: string, b: string, d: number) => {
    const [x, y] = a < b ? [a, b] : [b, a]
    liaisons.set(`${x}|${y}`, { a: x, b: y, d })
  }

  for (let i = 0; i < noeuds.length; i++) {
    for (let j = i + 1; j < noeuds.length; j++) {
      if (!etrangers(noeuds[i], noeuds[j])) continue
      const d = distanceVolOiseauKm(NOEUDS_GPS[noeuds[i]], NOEUDS_GPS[noeuds[j]])
      if (d <= SEUIL_LIAISON_KM) lier(noeuds[i], noeuds[j], d)
    }
  }

  // Les axes parallèles se rejoignent par des rues de quartier : chaque carrefour se relie à ses voisins les plus proches
  // d'un autre axe. Un bout de transversale ne peut pas être une impasse, il débouche sur l'axe voisin.
  for (const n of noeuds) {
    if (ZONE_KALOUM.has(n)) continue
    const impasse = (g.get(n)?.length ?? 0) === 1
    const voisins = noeuds
      .filter((m) => m !== n && etrangers(n, m))
      .map((m) => ({ m, d: distanceVolOiseauKm(NOEUDS_GPS[n], NOEUDS_GPS[m]) }))
      .filter((v) => v.d <= SEUIL_VOISIN_KM)
      .sort((a, b) => a.d - b.d)
      .slice(0, impasse ? 3 : 2)
    for (const v of voisins) lier(n, v.m, v.d)
  }

  let index = 0
  for (const { a, b, d } of liaisons.values()) {
    const distance = Math.round(d * 1.25 * 10) / 10
    const base = { code: `L-${index++}`, groupe: 'G4' as GroupeId, etat: 'modere' as Etat, distance, duree: Math.max(1, Math.round((distance / VITESSE_LIAISON_KMH) * 60)), usure: 1.3, liaison: true }
    add(a, { ...base, to: b })
    add(b, { ...base, to: a })
  }
  return g
})()


// Seuls les quartiers reliés au réseau principal (via le Pont du 8 Novembre) sont proposés.
export const QUARTIERS_RELIES = (() => {
  const seen = new Set(['Pont du 8 Novembre'])
  const queue = ['Pont du 8 Novembre']
  while (queue.length) {
    for (const e of GRAPH.get(queue.shift()!) ?? []) {
      if (!seen.has(e.to)) (seen.add(e.to), queue.push(e.to))
    }
  }
  return QUARTIERS.filter((q) => seen.has(q))
})()

type Strategie = 'rapide' | 'preserve'

function cost(e: Edge, s: Strategie) {
  return s === 'rapide' ? e.duree : e.distance * e.usure * USURE_ETAT[e.etat]
}

function shortest(from: string, to: string, s: Strategie) {
  const kaloumAutorise = ZONE_KALOUM.has(from) || ZONE_KALOUM.has(to)
  const dist = new Map<string, number>([[from, 0]])
  const prev = new Map<string, { node: string; edge: Edge }>()
  const done = new Set<string>()
  while (true) {
    let current: string | undefined
    let best = Infinity
    for (const [n, d] of dist) if (!done.has(n) && d < best) ((best = d), (current = n))
    if (!current || current === to) break
    done.add(current)
    for (const e of GRAPH.get(current) ?? []) {
      if (e.groupe === 'G5' && !kaloumAutorise) continue
      const nd = best + cost(e, s)
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd)
        prev.set(e.to, { node: current, edge: e })
      }
    }
  }
  if (!prev.has(to)) return null
  const nodes = [to]
  const edges: Edge[] = []
  for (let n = to; n !== from; ) {
    const p = prev.get(n)!
    edges.unshift(p.edge)
    nodes.unshift(p.node)
    n = p.node
  }
  return { nodes, edges }
}

export type Chaussee = 'Bonne' | 'Correcte' | 'Dégradée'

export type Trajet = {
  strategie: Strategie
  nodes: string[]
  path: LatLng[]
  lines: { path: LatLng[]; etat: Etat }[]
  axes: string[]
  duree: number
  distance: number
  etat: Etat
  chaussee: Chaussee
  key: string
}

function build(from: string, to: string, s: Strategie): Trajet | null {
  const r = shortest(from, to, s)
  if (!r) return null
  const path = r.nodes.map((n) => NOEUDS_GPS[n])
  const distance = r.edges.reduce((a, e) => a + e.distance, 0)
  const usureMoy = r.edges.reduce((a, e) => a + e.usure * e.distance, 0) / (distance || 1)
  const axes = r.edges
    .filter((e) => !e.liaison)
    .map((e) => getGroupe(e.groupe).short)
    .filter((n, i, arr) => n !== arr[i - 1])
  return {
    strategie: s,
    nodes: r.nodes,
    path,
    lines: r.edges.map((e, i) => ({ path: [path[i], path[i + 1]], etat: e.etat })),
    axes,
    duree: r.edges.reduce((a, e) => a + e.duree, 0),
    distance: Math.round(distance * 10) / 10,
    etat: worstEtat(r.edges),
    chaussee: usureMoy < 1.15 ? 'Bonne' : usureMoy < 1.4 ? 'Correcte' : 'Dégradée',
    key: r.edges.map((e) => e.code).join('-'),
  }
}

export function planTrajet(from: string, to: string) {
  if (from === to) return null
  const rapide = build(from, to, 'rapide')
  const candidat = build(from, to, 'preserve')
  if (!rapide || !candidat) return null
  // Une alternative n'est proposée que si elle reste raisonnable : pas de grand détour pour gagner un peu de confort.
  const raisonnable = candidat.duree <= rapide.duree * 1.2 && candidat.distance <= rapide.distance * 1.25
  const preserve = raisonnable ? candidat : rapide
  return { rapide, preserve, identiques: rapide.key === preserve.key }
}
