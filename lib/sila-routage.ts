import type { LatLng } from './sila-data'

export type RouteCalculee = { path: LatLng[]; distance: number; duree: number }
export const coordValide = (p: unknown): p is LatLng =>
  Array.isArray(p) && p.length === 2 && p.every(v => typeof v === 'number' && Number.isFinite(v)) &&
  Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180
export const dansConakry = (p: LatLng) => p[0] >= 9.3 && p[0] <= 10 && p[1] >= -14 && p[1] <= -13.1

export function urlOSRM(base: string, from: LatLng, to: LatLng, alternatives = false) {
  // Preserve an optional routing prefix, e.g. /routed-car.
  const url = new URL(base)
  url.pathname = url.pathname.replace(/\/+$/, '') + '/route/v1/driving/' + [from,to].map(p => p[1]+','+p[0]).join(';')
  url.search = new URLSearchParams({overview:'full',geometries:'geojson',steps:'false',radiuses:'500;500',alternatives:String(alternatives)}).toString()
  return url
}

export function lireRoutesOSRM(d: unknown): RouteCalculee[] {
  if (!d || typeof d !== 'object') return []
  const data = d as { code?: string; routes?: unknown[] }
  if (data.code !== 'Ok' || !Array.isArray(data.routes)) return []
  const routes: RouteCalculee[] = []
  for (const entry of data.routes.slice(0,3)) {
    if (!entry || typeof entry !== 'object') continue
    const r = entry as {geometry?:{coordinates?:unknown};distance?:number;duration?:number}
    const points = r.geometry?.coordinates
    if (!Array.isArray(points) || points.length < 2 || !points.every(p => Array.isArray(p) && p.length === 2 && coordValide([p[1],p[0]]))) continue
    if (typeof r.distance !== 'number' || typeof r.duration !== 'number' || !Number.isFinite(r.distance) || !Number.isFinite(r.duration) || r.distance < 0 || r.duration < 0) continue
    routes.push({path:points.map(p=>[p[1],p[0]] as LatLng),distance:Math.round(r.distance/100)/10,duree:Math.max(1,Math.round(r.duration/60))})
  }
  return routes.sort((a,b)=>a.duree-b.duree)
}
