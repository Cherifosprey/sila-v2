import { NextResponse } from 'next/server'
type Coord = [number,number]
const coord = (p: unknown): p is Coord => Array.isArray(p) && p.length === 2 && p.every(v => typeof v === 'number' && Number.isFinite(v)) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180
// Le serveur de démonstration est réservé aux essais. Pour un usage public,
// configurer une instance OSRM autorisée (OSRM_BASE_URL).
let dernierEssai = 0
export async function POST(req: Request) {
  try {
    const { from, to } = await req.json()
    if (!coord(from) || !coord(to)) return NextResponse.json({ erreur:'Coordonnées invalides.' }, {status:400})
    if (![from,to].every(p=>p[0]>=9.3 && p[0]<=10 && p[1]>=-14 && p[1]<=-13.1)) return NextResponse.json({ erreur:'Trajet hors zone de couverture de Conakry.' }, {status:400})
    const base = process.env.OSRM_BASE_URL || ((process.env.SAKITOO_MODE !== 'production' && process.env.CHAPCHAP_MODE !== 'production') ? 'https://router.project-osrm.org' : '')
    if (!base) return NextResponse.json({ erreur:'Calcul routier non configuré : destination affichée.' }, {status:503})
    if (!process.env.OSRM_BASE_URL) {
      if (Date.now()-dernierEssai < 1000) return NextResponse.json({ erreur:'Calcul momentanément occupé. Réessayez.' }, {status:429})
      dernierEssai = Date.now()
    }
    const url = new URL('/route/v1/driving/'+[from,to].map(p=>p[1]+','+p[0]).join(';'), base)
    url.search = new URLSearchParams({ overview:'full', geometries:'geojson', steps:'false', radiuses:'250;250', alternatives:'true' }).toString()
    const r = await fetch(url, { cache:'no-store', signal:AbortSignal.timeout(10000) })
    if (!r.ok) throw Error('OSRM indisponible')
    const d = await r.json()
    if (d.code !== 'Ok' || !Array.isArray(d.routes)) throw Error('Pas de trajet')
    const routes: { path: Coord[]; distance: number; duree: number }[] = []
    for (const route of d.routes.slice(0,3)) {
      const points: unknown = route.geometry?.coordinates
      if (!Array.isArray(points) || points.length < 2 || !points.every(p => Array.isArray(p) && p.length === 2 && p.every(v => typeof v === 'number' && Number.isFinite(v)) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90)) continue
      if (!Number.isFinite(route.distance) || !Number.isFinite(route.duration) || route.distance < 0 || route.duration < 0) continue
      routes.push({ path:points.map((p:Coord)=>[p[1],p[0]]), distance:Math.round(route.distance/100)/10, duree:Math.max(1,Math.round(route.duration/60)) })
    }
    if (!routes.length) throw Error('Pas de trajet')
    routes.sort((a,b)=>a.duree-b.duree)
    return NextResponse.json({ path:routes[0].path, routes, source:'OpenStreetMap / OSRM', traficMesure:false })

  } catch { return NextResponse.json({ erreur:'Trajet routier indisponible : destination affichée.' }, {status:503}) }
}
