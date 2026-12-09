import { NextResponse } from 'next/server'
import { coordValide, dansConakry, lireRoutesOSRM, urlOSRM } from '@/lib/sila-routage'

// Public OSRM is only a light, non-commercial testing service. Set OSRM_BASE_URL
// to an authorized instance before public/commercial operation.
let dernierEssai = 0
export async function POST(req: Request) {
  const body = await req.json().catch(()=>null)
  const from = body?.from, to = body?.to
  const erreur = (message:string, code:string, status:number) => NextResponse.json({erreur:message,code},{status,headers:{'Cache-Control':'no-store'}})
  if (!coordValide(from) || !coordValide(to)) return erreur('Coordonnées invalides.','COORDONNEES',400)
  if (!dansConakry(to)) return erreur('Destination hors zone de couverture de Conakry.','DESTINATION_HORS_ZONE',400)
  if (!dansConakry(from)) return erreur('Départ hors de Conakry. Choisissez un départ local pour tester.','DEPART_HORS_ZONE',400)
  const base = process.env.OSRM_BASE_URL?.trim() || ((process.env.SAKITOO_MODE !== 'production' && process.env.CHAPCHAP_MODE !== 'production') ? 'https://router.project-osrm.org' : '')
  if (!base) return erreur('Moteur de calcul routier non configuré.','NON_CONFIGURE',503)
  if (!process.env.OSRM_BASE_URL?.trim()) {
    if (Date.now()-dernierEssai < 1000) return erreur('Calcul momentanément occupé. Réessayez.','LIMITE',429)
    dernierEssai = Date.now()
  }
  try {
    const url = urlOSRM(base,from,to,body?.alternatives !== false)
    const r = await fetch(url, {cache:'no-store',signal:AbortSignal.timeout(20000),headers:{Accept:'application/json','User-Agent':'SILA-Web-Routing/1.0 (+https://sila.afrikadema.com)','Referer':'https://sila.afrikadema.com/'}})
    if (r.status===429) return erreur('Le moteur routier est temporairement saturé. Réessayez.','LIMITE',429)
    const d = await r.json().catch(()=>null)
    if (d?.code === 'NoRoute' || d?.code === 'NoSegment') return erreur('Aucune route accessible trouvée pour ces points. Choisissez un autre départ.','AUCUNE_ROUTE',422)
    if (!r.ok) return erreur('Le moteur routier ne répond pas correctement. Réessayez.','MOTEUR',503)
    const routes = lireRoutesOSRM(d)
    if (!routes.length) return erreur('Aucun trajet routier valide reçu. Réessayez.','AUCUNE_ROUTE',422)
    return NextResponse.json({path:routes[0].path,routes,source:'OpenStreetMap / OSRM',traficMesure:false},{headers:{'Cache-Control':'no-store'}})
  } catch {
    return erreur('Connexion au moteur routier indisponible. Réessayez.','MOTEUR',503)
  }
}
