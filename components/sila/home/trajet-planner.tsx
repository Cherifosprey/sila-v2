'use client'

import Link from 'next/link'
import { useId, useMemo, useState } from 'react'
import { ArrowUpDown, ChevronDown, ChevronRight, Fuel, MapPin, ShieldCheck, X, Zap } from 'lucide-react'
import { TrafficBadge } from '@/components/sila/primitives'
import { nearestStationToPath } from '@/lib/sila-data'
import { planTrajet, QUARTIERS_RELIES, type Chaussee, type Trajet } from '@/lib/sila-route-planner'
import { cn } from '@/lib/utils'

const CHAUSSEE_STYLE: Record<Chaussee, string> = {
  Bonne: 'bg-fluide/15 text-fluide',
  Correcte: 'bg-modere/15 text-modere',
  Dégradée: 'bg-dense/15 text-dense',
}

function QuartierSelect({ label, value, onChange, icon }: { label: string; value: string; onChange: (v: string) => void; icon: React.ReactNode }) {
  const id = useId()
  return (
    <div className="relative flex min-h-14 items-center gap-3 rounded-2xl bg-muted px-3">
      {icon}
      <div className="flex min-w-0 flex-1 flex-col">
        <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
          {label}
        </label>
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn('w-full appearance-none truncate bg-transparent pr-6 text-base font-semibold outline-none', value ? 'text-foreground' : 'text-muted-foreground')}
        >
          <option value="" disabled>
            Choisir un quartier
          </option>
          {QUARTIERS_RELIES.map((q) => (
            <option key={q} value={q}>
              {q}
            </option>
          ))}
        </select>
      </div>
      <ChevronDown className="pointer-events-none absolute right-3 size-4 text-muted-foreground" aria-hidden />
    </div>
  )
}

function OptionCard({ trajet, titre, conseil, icon, selected, onSelect }: { trajet: Trajet; titre: string; conseil: string; icon: React.ReactNode; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn('flex w-full flex-col gap-2 rounded-2xl border-2 p-3 text-left', selected ? 'border-primary bg-primary/5' : 'border-transparent bg-muted')}
    >
      <div className="flex items-center gap-2">
        <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full', selected ? 'bg-primary text-primary-foreground' : 'bg-card text-primary')}>{icon}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-tight">{titre}</p>
          <p className="text-xs text-muted-foreground">{conseil}</p>
        </div>
        <p className="shrink-0 text-right">
          <span className="text-lg font-bold">{trajet.duree}</span>
          <span className="text-xs text-muted-foreground"> min</span>
        </p>
      </div>
      <p className="text-pretty text-sm leading-snug">
        <span className="text-muted-foreground">Passez par </span>
        <span className="font-semibold">{trajet.axes.join(' → ')}</span>
        <span className="text-muted-foreground"> · {trajet.distance.toLocaleString('fr-FR')} km</span>
      </p>
      <div className="flex flex-wrap gap-2">
        <TrafficBadge etat={trajet.etat} />
        <span className={cn('inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold', CHAUSSEE_STYLE[trajet.chaussee])}>Chaussée {trajet.chaussee.toLowerCase()}</span>
      </div>
    </button>
  )
}

export function TrajetPlanner() {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [choix, setChoix] = useState<'rapide' | 'preserve'>('rapide')
  const complet = from !== '' && to !== ''
  const plan = useMemo(() => (from && to ? planTrajet(from, to) : null), [from, to])
  const actif = plan ? (plan.identiques ? plan.rapide : plan[choix]) : null
  const station = useMemo(() => (actif ? nearestStationToPath(actif.path) : null), [actif])
  const annuler = () => {
    setFrom('')
    setTo('')
    setChoix('rapide')
  }

  return (
    <section aria-labelledby="trajet-title" className="mx-4 flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <h2 id="trajet-title" className="text-lg font-bold">
          Votre trajet
        </h2>
        {(from || to) && (
          <button type="button" onClick={annuler} className="flex min-h-11 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold text-foreground">
            <X className="size-4" aria-hidden />
            Annuler
          </button>
        )}
      </div>

      <div className="relative flex flex-col gap-2">
        <QuartierSelect label="Départ" value={from} onChange={setFrom} icon={<span className="size-3 shrink-0 rounded-full border-[3px] border-primary" aria-hidden />} />
        <QuartierSelect label="Arrivée" value={to} onChange={setTo} icon={<MapPin className="size-4 shrink-0 text-dense" aria-hidden />} />
        <button
          type="button"
          onClick={() => {
            setFrom(to)
            setTo(from)
          }}
          className="absolute right-10 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-card text-primary shadow-soft"
        >
          <ArrowUpDown className="size-4" aria-hidden />
          <span className="sr-only">Inverser départ et arrivée</span>
        </button>
      </div>

      {!complet ? null : !plan || !actif ? (
        <p className="rounded-2xl bg-muted p-3 text-sm text-muted-foreground">
          {from === to ? 'Choisissez deux quartiers différents pour voir les itinéraires.' : 'Aucun itinéraire connu entre ces deux quartiers pour le moment.'}
        </p>
      ) : (
        <>
          {plan.identiques ? (
            <OptionCard
              trajet={plan.rapide}
              titre="Le meilleur itinéraire"
              conseil="Le plus rapide et le plus doux pour votre voiture"
              icon={<Zap className="size-4" aria-hidden />}
              selected
              onSelect={() => {}}
            />
          ) : (
            <div className="flex flex-col gap-2">
              <OptionCard
                trajet={plan.rapide}
                titre="Pour aller plus vite"
                conseil="Le trajet le plus court en temps"
                icon={<Zap className="size-4" aria-hidden />}
                selected={choix === 'rapide'}
                onSelect={() => setChoix('rapide')}
              />
              <OptionCard
                trajet={plan.preserve}
                titre="Pour préserver votre voiture"
                conseil="Meilleure chaussée, moins d'arrêts"
                icon={<ShieldCheck className="size-4" aria-hidden />}
                selected={choix === 'preserve'}
                onSelect={() => setChoix('preserve')}
              />
            </div>
          )}
          {station && (
            <Link href={`/services/stations/${station.station.id}`} className="flex flex-col gap-2 rounded-2xl bg-accent p-3 text-accent-foreground">
              <span className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Fuel className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block text-pretty font-bold">Passez faire votre plein à {station.station.name}</span>
                  <span className="block text-pretty">
                    {station.d < 0.3 ? 'Directement sur votre trajet' : `À ${station.d.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km de votre trajet`} · {station.station.quartier}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0" aria-hidden />
              </span>
              <span className="text-pretty text-sm leading-relaxed">
                {"C'est la station TotalEnergies la plus proche de votre itinéraire. Le carburant TotalEnergies Excellium garde votre moteur propre et performant."}
              </span>
            </Link>
          )}
          <p className="text-xs leading-relaxed text-muted-foreground">{"État de la chaussée estimé selon le type d'axe."}</p>
        </>
      )}
    </section>
  )
}
