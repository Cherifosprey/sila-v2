'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { SilaMap } from '@/components/sila/map/sila-map'
import type { LatLng } from '@/lib/sila-data'
type RouteResponse = { path?: LatLng[]; erreur?: string }
export function DestinationMap({ destination, nom, retour }: { destination: LatLng | null; nom: string; retour: string }) {
  const [origine, setOrigine] = useState<LatLng>()
  const [path, setPath] = useState<LatLng[]>([])
  const [message, setMessage] = useState('Recherche de votre position…')
  const lat = destination?.[0], lng = destination?.[1]
  useEffect(() => {
    if (lat === undefined || lng === undefined) { setMessage('Coordonnées indisponibles.'); return }
    if (!navigator.geolocation) { setMessage('GPS indisponible : destination affichée.'); return }
    const controller = new AbortController()
    navigator.geolocation.getCurrentPosition(async p => {
      if (controller.signal.aborted) return
      const from: LatLng = [p.coords.latitude,p.coords.longitude]
      setOrigine(from)
      setMessage('Calcul du trajet…')
      try {
        const r = await fetch('/api/itineraire', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ from, to:[lat,lng] }), signal:controller.signal })
        const d = await r.json() as RouteResponse
        if (!r.ok || !d.path?.length) throw new Error(d.erreur || 'Trajet indisponible')
        setPath(d.path)
        setMessage('')
      } catch (e) { if (!controller.signal.aborted) setMessage(e instanceof Error ? e.message : 'Trajet indisponible. Destination affichée.') }
    }, () => { if (!controller.signal.aborted) setMessage('GPS non autorisé : destination affichée.') }, { enableHighAccuracy:true, timeout:12000, maximumAge:10000 })
    return () => controller.abort()
  }, [lat,lng])
  return <main className="fixed inset-0 isolate h-dvh w-full bg-background">
    {destination && <SilaMap pleinEcran center={destination} zoom={17} markers={[{ position:destination,label:nom }]} user={origine} fitTo={path.length > 1 ? path : undefined} lines={path.length > 1 ? [{ path, etat:'fluide', weight:6 }] : []} />}
    <Link href={retour} aria-label="Retour" className="absolute left-4 top-[max(1rem,env(safe-area-inset-top))] z-[1000] flex size-12 items-center justify-center rounded-full bg-card text-foreground shadow-lift"><ArrowLeft className="size-6" /></Link>
    {message && <p role="status" className="absolute bottom-8 left-4 right-4 z-[1000] mx-auto max-w-sm rounded-2xl bg-card/95 p-3 text-center text-sm shadow-soft">{message}</p>}
  </main>
}
