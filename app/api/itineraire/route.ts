import { NextResponse } from 'next/server'
type Coord = [number,number]
const coord = (p: unknown): p is Coord => Array.isArray(p) && p.length === 2 && p.every(v => typeof v === 'number' && Number.isFinite(v)) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180
// Le serveur de démonstration est réservé aux essais. Pour un usage public,
// configurer une instance OSRM autorisée (OSRM_BASE_URL).
export async function POST(req: Request) {
  try {
    const { from, to } = await req.json()
    if (!coord(from) || !coord(to)) return NextResponse.json({ erreur:'Coordonnées invalides.' }, {status:400})
    const base = process.env.OSRM_BASE_URL || ((process.env.SAKITOO_MODE !== 'production' && process.env.CHAPCHAP_MODE !== 'production') ? 'https://router.project-osrm.org' : '')
    if (!base) return NextResponse.json({ erreur:'Calcul routier non configuré : destination affichée.' }, {status:503})
    const url = new URL('/route/v1/driving/'+[from,to].map(p=>p[1]+','+p[0]).join(';'), base)
    url.search = new URLSearchParams({ overview:'full', geometries:'geojson', steps:'false', radiuses:'250;250' }).toString()
    const r = await fetch(url, { cache:'no-store', signal:AbortSignal.timeout(10000) })
    if (!r.ok) throw Error('OSRM indisponible')
    const d = await r.json()
    const points: unknown = d.routes?.[0]?.geometry?.coordinates
    if (d.code !== 'Ok' || !Array.isArray(points) || points.length < 2 || !points.every(p => Array.isArray(p) && p.length === 2 && p.every(v => typeof v === 'number' && Number.isFinite(v)) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90)) throw Error('Pas de trajet')
    return NextResponse.json({ path:points.map((p:Coord)=>[p[1],p[0]]) })
  } catch { return NextResponse.json({ erreur:'Trajet routier indisponible : destination affichée.' }, {status:503}) }
}
