import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AlertTriangle, Bell, ChevronLeft, ChevronRight, Clock, GitFork, MapPin, Navigation, Ruler } from 'lucide-react'
import { AXES, ETAT_LABEL, getAxe } from '@/lib/sila-data'
import { HUBS, getGroupe, noeudsOf, tronconsOf } from '@/lib/sila-network'
import { DemoBadge, EtatDot, PageHeader, TrafficBadge } from '@/components/sila/primitives'
import { AxeMap } from '@/components/sila/axes/axe-map'

export function generateStaticParams() {
  return AXES.map((a) => ({ id: a.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const axe = getAxe(id)
  return { title: axe ? `Tronçon ${axe.code} · ${axe.depart} → ${axe.arrivee} — Sila` : 'Tronçon — Sila' }
}

export default async function AxeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const axe = getAxe(id)
  if (!axe) notFound()

  const groupe = getGroupe(axe.groupe)
  const siblings = tronconsOf(axe.groupe)
  const index = siblings.findIndex((t) => t.code === axe.code)
  const prev = siblings[index - 1]
  const next = siblings[index + 1]
  const noeuds = noeudsOf(axe.code)
  const hub = HUBS.find((h) => h.id === axe.hub)!

  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader title={`${axe.depart} → ${axe.arrivee}`} subtitle={`Tronçon ${axe.code} · ${groupe.name}${axe.label ? ` · ${axe.label}` : ''}`} back="/axes" />

      <div className="px-4">
        <div className="relative h-60 overflow-hidden rounded-3xl shadow-soft">
          <AxeMap id={axe.id} />
        </div>
      </div>

      <section className="mx-4 grid grid-cols-3 gap-2">
        <Stat icon={<Clock className="size-4" aria-hidden />} value={`${axe.duree} min`} label="Durée" />
        <Stat icon={<Ruler className="size-4" aria-hidden />} value={`${axe.distance.toLocaleString('fr-FR')} km`} label="Distance" />
        <div className="flex flex-col items-start gap-1.5 rounded-2xl bg-card p-3 shadow-soft">
          <span className="text-xs text-muted-foreground">État</span>
          <TrafficBadge etat={axe.etat} label={ETAT_LABEL[axe.etat]} />
        </div>
      </section>

      <p className="mx-4 rounded-2xl bg-accent p-4 text-sm leading-relaxed text-accent-foreground">{axe.info}</p>

      <section className="mx-4 flex flex-col gap-1 rounded-3xl bg-card p-4 shadow-soft">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-bold">Itinéraire du tronçon</h2>
          <DemoBadge />
        </div>
        <ol className="flex flex-col">
          {axe.points.map((p, i) => (
            <li key={p} className="flex items-start gap-3">
              <span className="flex flex-col items-center self-stretch pt-1">
                <span className={`size-3 rounded-full border-2 ${i === 0 || i === axe.points.length - 1 ? 'border-primary bg-primary' : 'border-primary bg-card'}`} aria-hidden />
                {i < axe.points.length - 1 && <span className="my-1 w-0.5 flex-1 bg-border" aria-hidden />}
              </span>
              <span className="flex flex-1 items-start justify-between gap-3 pb-4">
                <span className="text-sm font-semibold">{p}</span>
                {i < axe.segments.length && (
                  <span className="flex shrink-0 items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
                    <EtatDot etat={axe.segments[i].etat} />
                    {axe.segments[i].duree} min
                  </span>
                )}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {noeuds.length > 0 && (
        <section className="mx-4 flex flex-col gap-2">
          <h2 className="font-bold">Carrefours raccordés</h2>
          <ul className="flex flex-col overflow-hidden rounded-3xl bg-card shadow-soft">
            {noeuds.map((n) => (
              <li key={n.name} className="flex items-center gap-3 border-b border-border p-3 last:border-0">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
                  <GitFork className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{n.name}</span>
                  <span className="block text-xs text-muted-foreground">{n.categorie}</span>
                </span>
                <span className="flex shrink-0 flex-wrap justify-end gap-1">
                  {n.troncons
                    .filter((c) => c !== axe.code)
                    .map((c) => (
                      <Link key={c} href={`/axes/${c}`} className="flex min-h-8 items-center rounded-lg bg-muted px-2 text-xs font-bold tabular-nums text-foreground">
                        {c}
                      </Link>
                    ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mx-4 flex flex-col gap-2">
        <h2 className="font-bold">Signalements</h2>
        {axe.signalements.length ? (
          axe.signalements.map((s) => (
            <div key={s.detail} className="flex items-center gap-3 rounded-2xl bg-card p-3 shadow-soft">
              <span className="flex size-10 items-center justify-center rounded-xl bg-modere-soft text-modere">
                <AlertTriangle className="size-5" aria-hidden />
              </span>
              <span className="flex-1">
                <span className="block text-sm font-semibold">{s.type}</span>
                <span className="block text-sm text-muted-foreground">{s.detail}</span>
              </span>
              <span className="text-xs text-muted-foreground">{s.temps}</span>
            </div>
          ))
        ) : (
          <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground shadow-soft">Aucun signalement sur ce tronçon pour le moment.</p>
        )}
      </section>

      <div className="mx-4 flex items-center gap-3 rounded-2xl bg-card p-3 shadow-soft">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
          <MapPin className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">
            Hub {hub.id} · {hub.name}
          </span>
          <span className="block text-xs text-muted-foreground">
            {hub.priorite} · {hub.detail}
          </span>
        </span>
      </div>

      {(prev || next) && (
        <nav aria-label={`Autres tronçons de ${groupe.name}`} className="mx-4 grid grid-cols-2 gap-2">
          {prev ? (
            <Link href={`/axes/${prev.id}`} className="flex min-h-14 items-center gap-2 rounded-2xl bg-card px-3 shadow-soft">
              <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0">
                <span className="block text-xs text-muted-foreground">Précédent · {prev.code}</span>
                <span className="block truncate text-sm font-semibold">{prev.depart}</span>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/axes/${next.id}`} className="flex min-h-14 items-center justify-end gap-2 rounded-2xl bg-card px-3 text-right shadow-soft">
              <span className="min-w-0">
                <span className="block text-xs text-muted-foreground">Suivant · {next.code}</span>
                <span className="block truncate text-sm font-semibold">{next.arrivee}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          )}
        </nav>
      )}

      <div className="mx-4 grid grid-cols-2 gap-2">
        <button type="button" className="flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-accent font-semibold text-accent-foreground">
          <Bell className="size-5" aria-hidden />
          Suivre
        </button>
        <Link
          href={`/traffic/itineraire?from=${encodeURIComponent(axe.depart)}&to=${encodeURIComponent(axe.arrivee)}`}
          className="flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-primary-foreground shadow-lift"
        >
          <Navigation className="size-5" aria-hidden />
          Y aller
        </Link>
      </div>
    </main>
  )
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-card p-3 shadow-soft">
      <span className="flex items-center gap-1 text-xs text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="text-lg font-bold tabular-nums">{value}</span>
    </div>
  )
}
