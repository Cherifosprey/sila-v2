import type { Etat, LatLng } from '@/lib/sila-data'
import { getGroupe, NOEUDS_GPS, TRONCONS, worstEtat, type GroupeId } from '@/lib/sila-network'
import { LIAISONS, ROAD_STATS } from '@/lib/sila-roads'
import { COEFF_LIAISON, coefficient, etatDeCoefficient } from '@/lib/sila-trafic-horaire'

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
  distance: number
  /** Durée à vide en minutes ; multipliée par le coefficient horaire du tronçon. */
  libre: number
  usure: number
  /** Tracé routier du départ vers `to`. */
  trace: LatLng[]
  // Courte rue entre deux carrefours voisins de deux axes différents : jamais affichée comme un axe.
  liaison?: boolean
}

export const QUARTIERS = Object.keys(NOEUDS_GPS).sort((a, b) => a.localeCompare(b, 'fr'))

// Kaloum est une péninsule : on n'y entre que pour s'y rendre ou en partir, jamais pour traverser.
const ZONE_KALOUM = new Set(['Pont du 8 Novembre', 'Tombo / Coronthie', 'Zone Portuaire', 'Boulbinet / Almamya'])

function coeffEdge(e: Edge, quand: Date) {
  return e.liaison ? COEFF_LIAISON : coefficient(e.code, quand)
}

function etatEdge(e: Edge, quand: Date): Etat {
  return etatDeCoefficient(coeffEdge(e, quand))
}

function dureeEdge(e: Edge, quand: Date) {
  return Math.max(1, Math.round(e.libre * coeffEdge(e, quand)))
}

const inverse = (t: LatLng[]) => [...t].reverse()

// Graphe : les tronçons structurants (tracés et distances OSM) + 21 liaisons de quartier confirmées par le routage OSM.
// Les liaisons dont le détour réel dépasse ×1,8 le vol d'oiseau ont été écartées : ce n'étaient pas de vrais raccords.
const GRAPH = (() => {
  const g = new Map<string, Edge[]>()
  const add = (from: string, e: Edge) => {
    if (!g.has(from)) g.set(from, [])
    g.get(from)!.push(e)
  }
  for (const t of TRONCONS) {
    t.segments.forEach((s, i) => {
      const a = t.points[i]
      const b = t.points[i + 1]
      const libre = ROAD_STATS[`${a}|${b}`]?.[1] ?? Math.max(1, Math.round(s.distance * 2))
      const base = { code: t.code, groupe: t.groupe, distance: s.distance, libre, usure: USURE_GROUPE[t.groupe] }
      add(a, { ...base, to: b, trace: s.trace })
      add(b, { ...base, to: a, trace: inverse(s.trace) })
    })
  }
  LIAISONS.forEach((l, index) => {
    const base = { code: `L-${index}`, groupe: 'G4' as GroupeId, distance: l.km, libre: l.min, usure: 1.3, liaison: true }
    add(l.a, { ...base, to: l.b, trace: l.trace })
    add(l.b, { ...base, to: l.a, trace: inverse(l.trace) })
  })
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

function cost(e: Edge, s: Strategie, quand: Date) {
  return s === 'rapide' ? dureeEdge(e, quand) : e.distance * e.usure * USURE_ETAT[etatEdge(e, quand)]
}

function shortest(from: string, to: string, s: Strategie, quand: Date) {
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
      const nd = best + cost(e, s, quand)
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
  /** Géométrie routière continue du trajet (suit les rues OSM, sans ligne droite entre carrefours). */
  path: LatLng[]
  lines: { path: LatLng[]; etat: Etat }[]
  axes: string[]
  duree: number
  distance: number
  etat: Etat
  chaussee: Chaussee
  key: string
}

function build(from: string, to: string, s: Strategie, quand: Date): Trajet | null {
  const r = shortest(from, to, s, quand)
  if (!r) return null
  const etats = r.edges.map((e) => ({ etat: etatEdge(e, quand) }))
  const path: LatLng[] = [r.edges[0].trace[0], ...r.edges.flatMap((e) => e.trace.slice(1))]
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
    lines: r.edges.map((e, i) => ({ path: e.trace, etat: etats[i].etat })),
    axes,
    duree: r.edges.reduce((a, e) => a + dureeEdge(e, quand), 0),
    distance: Math.round(distance * 10) / 10,
    etat: worstEtat(etats),
    chaussee: usureMoy < 1.15 ? 'Bonne' : usureMoy < 1.4 ? 'Correcte' : 'Dégradée',
    key: r.edges.map((e) => e.code).join('-'),
  }
}

export function planTrajet(from: string, to: string, quand: Date = new Date()) {
  if (from === to) return null
  const rapide = build(from, to, 'rapide', quand)
  const candidat = build(from, to, 'preserve', quand)
  if (!rapide || !candidat) return null
  // Une alternative n'est proposée que si elle reste raisonnable : pas de grand détour pour gagner un peu de confort.
  const raisonnable = candidat.duree <= rapide.duree * 1.2 && candidat.distance <= rapide.distance * 1.25
  const preserve = raisonnable ? candidat : rapide
  return { rapide, preserve, identiques: rapide.key === preserve.key }
}

/** Contrôle d'intégrité du réseau : chaque carrefour relié, chaque tracé qui commence là où le précédent finit. */
export function auditReseau() {
  const trous: string[] = []
  for (const [from, edges] of GRAPH) {
    for (const e of edges) {
      const [a, b] = [NOEUDS_GPS[from], NOEUDS_GPS[e.to]]
      const d0 = Math.hypot(e.trace[0][0] - a[0], e.trace[0][1] - a[1])
      const d1 = Math.hypot(e.trace.at(-1)![0] - b[0], e.trace.at(-1)![1] - b[1])
      if (d0 > 1e-5 || d1 > 1e-5) trous.push(`${from} → ${e.to} (${e.code})`)
    }
  }
  const isoles = QUARTIERS.filter((q) => !QUARTIERS_RELIES.includes(q))
  return { noeuds: QUARTIERS.length, reliesAuPont: QUARTIERS_RELIES.length, isoles, trous, liaisons: LIAISONS.length }
}
