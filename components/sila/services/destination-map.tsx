'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, LocateFixed, Navigation, RefreshCw } from 'lucide-react'
import { SilaMap } from '@/components/sila/map/sila-map'
import { PLACES, type LatLng } from '@/lib/sila-data'
import { coordValide, dansConakry, type RouteCalculee } from '@/lib/sila-routage'
type Etat = 'gps' | 'calcul' | 'choix' | 'erreur' | 'ok'
type Origine = {position:LatLng; label:string; manuelle:boolean}
export function DestinationMap({ destination, nom, retour }: { destination: LatLng | null; nom: string; retour: string }) {
  const [origine,setOrigine] = useState<Origine>()
  const [route,setRoute] = useState<RouteCalculee>()
  const [etat,setEtat] = useState<Etat>('gps')
  const [message,setMessage] = useState('Recherche de votre position…')
  const [quartier,setQuartier] = useState('Kipé')
  const [afficherChoix,setAfficherChoix] = useState(false)
  const requete = useRef<AbortController | null>(null)
  const sequence = useRef(0)
  const lat=destination?.[0],lng=destination?.[1]

  const calculer = useCallback(async (o:Origine) => {
    const id=++sequence.current
    requete.current?.abort()
    setOrigine(o);setRoute(undefined);setAfficherChoix(false)
    if (lat===undefined || lng===undefined) {setEtat('erreur');setMessage('Coordonnées de destination indisponibles.');return}
    if (!dansConakry(o.position)) {setEtat('choix');setMessage('Votre position est hors de Conakry. Choisissez un point de départ local pour tester le trajet.');return}
    const controller=new AbortController()
    requete.current=controller
    const timer=window.setTimeout(()=>controller.abort(),26000)
    setEtat('calcul');setMessage('Calcul du trajet sur les routes…')
    try {
      const r=await fetch('/api/itineraire',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({from:o.position,to:[lat,lng],alternatives:false}),signal:controller.signal})
      const d=await r.json().catch(()=>null)
      const trajet=d?.routes?.[0] as RouteCalculee | undefined
      if (!r.ok || !trajet || !Array.isArray(trajet.path) || trajet.path.length<2 || !trajet.path.every(coordValide)) throw Error(d?.erreur || 'Le calcul routier n’a pas renvoyé de trajet.')
      if (id!==sequence.current) return
      setRoute(trajet);setEtat('ok');setMessage('')
    } catch(e) {
      if(id!==sequence.current) return
      setEtat('erreur');setMessage(controller.signal.aborted?'Le calcul a pris trop de temps. Réessayez.':e instanceof Error?e.message:'Calcul indisponible. Réessayez.')
    } finally {window.clearTimeout(timer)}
  },[lat,lng])

  const localiser=useCallback(()=>{
    const id=++sequence.current
    requete.current?.abort();setRoute(undefined);setOrigine(undefined);setAfficherChoix(false)
    if(lat===undefined || lng===undefined){setEtat('erreur');setMessage('Coordonnées de destination indisponibles.');return}
    if(!navigator.geolocation){setEtat('choix');setMessage('GPS indisponible. Choisissez un départ sur Conakry.');return}
    setEtat('gps');setMessage('Recherche de votre position…')
    navigator.geolocation.getCurrentPosition(p=>{
      if(id!==sequence.current)return
      const position:LatLng=[p.coords.latitude,p.coords.longitude]
      if(!coordValide(position)){setEtat('choix');setMessage('Position GPS invalide. Choisissez un départ.');return}
      void calculer({position,label:'Ma position GPS',manuelle:false})
    },e=>{
      if(id!==sequence.current)return
      setEtat('choix')
      setMessage(e.code===1?'Autorisez la localisation dans votre navigateur ou choisissez un départ.':'Position GPS introuvable. Réessayez ou choisissez un départ.')
    },{enableHighAccuracy:false,timeout:10000,maximumAge:30000})
  },[lat,lng,calculer])

  useEffect(()=>{
    localiser()
    return ()=>{sequence.current++;requete.current?.abort()}
  },[localiser])

  const choix=etat==='choix'||etat==='erreur'||afficherChoix
  const departCarte=origine&&dansConakry(origine.position)?origine.position:undefined
  return <main className="fixed inset-0 isolate h-dvh w-full bg-background">
    {destination && <SilaMap pleinEcran center={destination} zoom={17} markers={[{position:destination,label:nom,kind:'pin'},...(origine?.manuelle&&departCarte?[{position:departCarte,label:'Départ choisi : '+origine.label,kind:'lieu' as const}]:[])]} user={!origine?.manuelle?departCarte:undefined} fitTo={route ? [origine!.position,...route.path,destination] : undefined} lines={route ? [{path:route.path,etat:'fluide',weight:8}] : []} />}
    <Link href={retour} aria-label="Retour" className="absolute left-4 top-[max(1rem,env(safe-area-inset-top))] z-[1000] flex size-12 items-center justify-center rounded-full bg-card text-foreground shadow-lift"><ArrowLeft className="size-6" /></Link>
    {etat==='ok'&&route&&origine?.manuelle&&<p role="status" className="absolute top-[max(1rem,env(safe-area-inset-top))] left-20 right-4 z-[1000] rounded-2xl bg-card/95 px-3 py-2 text-xs shadow-soft">Départ choisi : {origine.label} · {route.distance} km · {route.duree} min estimées</p>}
    {(etat!=='ok'||afficherChoix)&&<section className="absolute bottom-[max(2rem,env(safe-area-inset-bottom))] left-4 right-4 z-[1000] mx-auto max-w-sm rounded-2xl bg-card p-4 text-sm shadow-lift">
      <p role="status" className="font-medium">{message}</p>
      {choix&&destination&&<div className="mt-3 flex flex-col gap-2">
        <label className="text-xs font-semibold" htmlFor="depart-local">Autre départ à Conakry</label>
        <select id="depart-local" value={quartier} onChange={e=>setQuartier(e.target.value)} className="min-h-11 rounded-xl border bg-background px-3">{Object.keys(PLACES).map(q=><option key={q}>{q}</option>)}</select>
        <button type="button" onClick={()=>void calculer({position:PLACES[quartier],label:quartier,manuelle:true})} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground font-semibold"><Navigation className="size-4"/>Calculer depuis ce départ</button>
        <button type="button" onClick={localiser} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-muted font-semibold"><LocateFixed className="size-4"/>Réessayer ma position GPS</button>
        {etat==='erreur'&&origine&&dansConakry(origine.position)&&<button type="button" onClick={()=>void calculer(origine)} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border font-semibold"><RefreshCw className="size-4"/>Réessayer le trajet</button>}
      </div>}
      {etat==='gps'&&!afficherChoix&&<button type="button" onClick={()=>setAfficherChoix(true)} className="mt-2 min-h-11 font-semibold text-primary">Choisir un départ manuellement</button>}
      <p className="mt-2 text-[11px] text-muted-foreground">Calcul routier OpenStreetMap / OSRM. Les coordonnées de départ et de destination sont transmises au moteur de calcul.</p>
    </section>}
    {etat==='ok'&&<div className="absolute bottom-0 left-2 z-[1000] rounded-t bg-card/90 px-1 text-[10px]"><a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noreferrer">Routage OSRM</a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer">Corriger la carte</a></div>}
  </main>
}
