'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { ArrowUpDown, Bike, Car, Circle, Clock, Fuel, MapPin, Navigation, Route as RouteIcon, Shuffle, Sparkles, Truck } from 'lucide-react'
import { SilaMap } from '@/components/sila/map/sila-map'
import { DemoBadge, EtatDot, PageHeader, PrimaryButton, TrafficBadge } from '@/components/sila/primitives'
import { useSila } from '@/components/sila/sila-provider'
import { PLACES, STATIONS, distanceKm, type Etat, type LatLng } from '@/lib/sila-data'
import { cn } from '@/lib/utils'

const PLACE_NAMES = Object.keys(PLACES)

function matchPlace(q: string | null, fallback: string) {
  if (!q) return fallback
  const found = PLACE_NAMES.find((p) => p.toLowerCase().startsWith(q.trim().toLowerCase()))
  return found ?? fallback
}

const VEHICULES = [
  { id: 'Automobile', label: 'Voiture', icon: Car, facteur: 1, note: 'Temps calculé pour une voiture' },
  { id: 'Moto', label: 'Moto', icon: Bike, facteur: 0.8, note: 'Moto : temps réduit de 20 %' },
  { id: 'Camion', label: 'Camion', icon: Truck, facteur: 1.2, note: 'Camion : temps augmenté de 20 %' },
] as const

function distanceToPathKm(p: LatLng, path: LatLng[]) {
  let best = Infinity
  for (let i = 0; i < path.length - 1; i++) {
    const [a, b] = [path[i], path[i + 1]]
    for (let t = 0; t <= 1; t += 0.05) best = Math.min(best, distanceKm(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]))
  }
  return best
}

type RouteReelle = { path: LatLng[]; distance: number; duree: number }
type Option = RouteReelle & { id: string; label: string; etat: Etat; via: string; icon: typeof Navigation }

export function ItineraireView() {
  const params = useSearchParams()
  const [from, setFrom] = useState(() => matchPlace(params.get('from'), 'Kipé'))
  const [to, setTo] = useState(() => matchPlace(params.get('to'), 'Kaloum'))
  const [selected, setSelected] = useState(params.get('mode') === 'malin' ? 'malin' : 'rapide')
  const { vehicules, activeVehiculeId } = useSila()
  const activeCategorie = vehicules.find((v) => v.id === activeVehiculeId)?.categorie
  const [vehiculeChoisi, setVehicule] = useState<string | null>(null)
  const vehicule = VEHICULES.find((v) => v.id === (vehiculeChoisi ?? activeCategorie)) ?? VEHICULES[0]

  const [routes, setRoutes] = useState<RouteReelle[]>([])
  const [erreurRoute, setErreurRoute] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    setRoutes([])
    setErreurRoute('')
    if (from === to) { setErreurRoute('Choisissez deux lieux différents.'); return }
    fetch('/api/itineraire', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({from:PLACES[from],to:PLACES[to]}), signal:controller.signal})
      .then(async r => { const d = await r.json(); if (!r.ok || !d.routes?.length) throw Error(d.erreur || 'Aucun trajet disponible'); if (!controller.signal.aborted) setRoutes(d.routes) })
      .catch(e => { if (!controller.signal.aborted) setErreurRoute(e instanceof Error ? e.message : 'Trajet indisponible') })
    return () => controller.abort()
  }, [from,to])
  const options: Option[] = useMemo(() => routes.map((r,i)=>({
    ...r, id:i===0?'rapide':i===1?'malin':'court', label:i===0?'Le plus rapide':`Alternative ${i}`,
    duree:Math.max(1,Math.round(r.duree*vehicule.facteur)), etat:'fluide', via:'réseau routier OSM',
    icon:i===0?Navigation:i===1?Shuffle:RouteIcon
  })), [routes,vehicule.facteur])

  const current = options.find((o) => o.id === selected) ?? options[0]
  const station = useMemo(() => {
    let best: { s: (typeof STATIONS)[number]; d: number } | null = null
    if (!current) return null
    for (const s of STATIONS) {
      const d = distanceToPathKm(s.position, current.path)
      if (!best || d < best.d) best = { s, d }
    }
    return best
  }, [current])

  return (
    <main className="flex min-h-dvh flex-col pb-32">
      <PageHeader title="Calcul du trajet" subtitle="Estimez votre temps de parcours" back="/traffic" />

      <div className="flex flex-col gap-4 px-4 pt-3">
        <div className="relative flex flex-col gap-2 rounded-3xl bg-card p-3 shadow-soft">
          <PlaceSelect label="Départ" value={from} onChange={setFrom} icon={<Circle className="size-4 fill-primary text-primary" aria-hidden />} />
          <PlaceSelect label="Arrivée" value={to} onChange={setTo} icon={<MapPin className="size-4 text-dense" aria-hidden />} />
          <button
            type="button"
            onClick={() => {
              setFrom(to)
              setTo(from)
            }}
            aria-label="Inverser départ et arrivée"
            className="absolute right-5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-accent text-primary"
          >
            <ArrowUpDown className="size-5" />
          </button>
        </div>

        <div className="relative h-56 overflow-hidden rounded-3xl shadow-soft">
          <SilaMap
            center={current?.path[0] ?? PLACES[to]}
            fitTo={current?.path}
            user={PLACES[from]}
            markers={[{ position: PLACES[to], label: to }, ...(station ? [{ position: station.s.position, label: station.s.name, kind: 'station' as const }] : [])]}
            lines={current ? options
              .filter((o) => o.id !== current.id)
              .map((o) => ({ path: o.path, etat: o.etat, weight: 3 }))
              .concat([{ path: current.path, etat: current.etat, weight: 7 }]) : []}
          />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">Je me déplace en</legend>
          <div className="flex gap-2">
            {VEHICULES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={vehicule.id === id}
                onClick={() => setVehicule(id)}
                className={cn(
                  'flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl text-sm font-semibold shadow-soft transition',
                  vehicule.id === id ? 'bg-primary text-primary-foreground' : 'bg-card',
                )}
              >
                <Icon className="size-5" aria-hidden /> {label}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{vehicule.note} · Durée indicative, sans mesure de trafic en temps réel.</p>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 flex w-full items-center justify-between text-lg font-bold">
            Itinéraires proposés
            <DemoBadge label="Durée estimée" />
          </legend>
          {!current && <p role="status" className="rounded-2xl bg-card p-4 text-sm">{erreurRoute || 'Calcul routier en cours…'}</p>}
          {options.map((o) => {
            const Icon = o.icon
            const active = o.id === current?.id
            return (
              <label
                key={o.id}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-3xl bg-card p-4 shadow-soft ring-2 transition',
                  active ? 'ring-primary' : 'ring-transparent',
                )}
              >
                <input type="radio" name="option" value={o.id} checked={active} onChange={() => setSelected(o.id)} className="sr-only" />
                <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-2xl', active ? 'bg-primary text-primary-foreground' : 'bg-accent text-primary')}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 font-semibold">
                    {o.label}
                    
                  </span>
                  <span className="block truncate text-sm text-muted-foreground">
                    Via {o.via} · {o.distance.toLocaleString('fr-FR')} km
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <span className="text-lg font-bold tabular-nums">{o.duree} min</span>

                </span>
              </label>
            )
          })}
        </fieldset>

        {current && <section className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
          <h2 className="font-bold">Détails du trajet</h2>
          <div className="flex items-center gap-3 text-sm">
            <Clock className="size-4 text-muted-foreground" aria-hidden />
            Arrivée estimée vers {new Date(Date.now() + current.duree * 60000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          </div>
          <p className="text-xs text-muted-foreground">Le trait vert indique le trajet proposé, pas un trafic mesuré.</p>
          {station && (
            <Link href={`/services/stations/${station.s.id}`} className="flex flex-col gap-2 rounded-2xl bg-accent p-3 text-accent-foreground">
              <span className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Fuel className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-bold">Faites votre plein à {station.s.name}</span>
                  <span className="block text-pretty">
                    {station.d < 0.3 ? 'Directement sur votre trajet' : `À ${station.d.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km de votre trajet`} · {station.s.quartier}
                  </span>
                </span>
              </span>
              <span className="text-pretty text-sm leading-relaxed">
                Station TotalEnergies la plus proche de votre itinéraire. Le carburant TotalEnergies Excellium aide à garder votre moteur propre et performant.
              </span>
            </Link>
          )}
        </section>}

        {current && <Link href={`/services/itineraire?lat=${PLACES[to][0]}&lng=${PLACES[to][1]}&nom=${encodeURIComponent(to)}`} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-primary-foreground"><Navigation className="size-5" aria-hidden /> Démarrer depuis ma position GPS</Link>}
      </div>
    </main>
  )
}

function PlaceSelect({ label, value, onChange, icon }: { label: string; value: string; onChange: (v: string) => void; icon: React.ReactNode }) {
  return (
    <label className="flex min-h-13 items-center gap-3 rounded-2xl bg-muted px-4 pr-16">
      {icon}
      <span className="sr-only">{label}</span>
      <span className="w-14 text-xs font-medium text-muted-foreground">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="min-w-0 flex-1 appearance-none bg-transparent text-base font-semibold outline-none">
        {PLACE_NAMES.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
    </label>
  )
}
