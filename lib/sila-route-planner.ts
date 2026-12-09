import type { Etat, LatLng } from '@/lib/sila-data'
import { getGroupe, NOEUDS_GPS, TRONCONS, worstEtat, type GroupeId } from '@/lib/sila-network'
import { propagerCongestion, segmentsOrientes } from './sila-topologie'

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
  trace: LatLng[]
}

export const QUARTIERS = Object.keys(NOEUDS_GPS).sort((a, b) => a.localeCompare(b, 'fr'))

// Kaloum est une péninsule : on n'y entre que pour s'y rendre ou en partir, jamais pour traverser.
const ZONE_KALOUM = new Set(['Pont du 8 Novembre', 'Tombo / Coronthie', 'Zone Portuaire', 'Boulbinet / Almamya'])

// Seules les intersections partagées et les transversales déclarées sont connectées.
const GRAPH = (() => {
  const g = new Map<string, Edge[]>()
  const add = (from: string, e: Edge) => {
    if (!g.has(from)) g.set(from, [])
    g.get(from)!.push(e)
  }
  const orientes = segmentsOrientes(TRONCONS)
  const observations = Object.fromEntries(orientes.map(e=>[e.id, TRONCONS.find(t=>t.code===e.axe)?.etat==='dense'?1:TRONCONS.find(t=>t.code===e.axe)?.etat==='modere'?0.5:0]))
  const propagation = propagerCongestion(orientes, observations)
  for (const t of TRONCONS) {
    const parts = t.points.length - 1
    t.segments.forEach((s, i) => {
      const a = t.points[i]
      const b = t.points[i + 1]
      const base = { code: t.code, groupe: t.groupe, distance: t.distance / parts, usure: USURE_GROUPE[t.groupe] }
      const impact = (sens: 'aller'|'retour') => {
        const v = propagation[t.code+':'+i+':'+sens] ?? 0
        const original = observations[t.code+':'+i+':'+sens] ?? 0
        const etat: Etat = v >= 0.8 ? 'dense' : v >= 0.2 ? 'modere' : 'fluide'
        return { etat, duree: Math.max(1,Math.round(s.duree*(1+Math.max(0,v-original)))) }
      }
      add(a, { ...base, ...impact('aller'), to: b, trace:s.trace })
      add(b, { ...base, ...impact('retour'), to: a, trace:[...s.trace].reverse() })
    })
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
  const path = r.edges.flatMap((e,i)=>i===0?e.trace:e.trace.slice(1))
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
    lines: r.edges.map((e) => ({ path: e.trace, etat: e.etat })),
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
