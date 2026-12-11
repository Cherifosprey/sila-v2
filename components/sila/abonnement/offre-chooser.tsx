'use client'

import { useState } from 'react'
import {
  ArrowRight,
  BarChart3,
  Building2,
  Check,
  Crown,
  Navigation,
  Truck,
  User,
  type LucideIcon,
} from 'lucide-react'
import { DataRequestForm } from '@/components/sila/abonnement/data-request-form'
import { PLANS, PRO_OFFERS, type BusinessOfferId, type PlanId } from '@/lib/sila-data'
import { cn } from '@/lib/utils'

type Audience = 'perso' | 'entreprise'

const PLAN_EXTRAS: Record<PlanId, { short: string; note: string; badge?: string }> = {
  standard: { short: 'Standard', note: 'Gratuit pour toujours. Aucune carte requise.' },
  ultime: { short: 'Ultime', note: 'Sans engagement. Annulez à tout moment.', badge: 'Populaire' },
}

const OFFER_EXTRAS: Record<BusinessOfferId, { note: string; badge?: string }> = {
  pro: { note: 'Pour les transporteurs. Annulez à tout moment.', badge: 'Recommandé' },
  data: { note: 'Devis adapté à votre étude ou institution.' },
}

export function OffreChooser({
  plan,
  onSelectPlan,
  entreprise,
  onActiverPro,
  proLabel = 'Activer Flotte Pro',
  onAudienceChange,
  disabled = false,
}: {
  plan: PlanId
  onSelectPlan: (id: PlanId) => void
  entreprise: string | null
  onActiverPro: (nom: string) => void
  proLabel?: string
  onAudienceChange?: (audience: Audience) => void
  disabled?: boolean
}) {
  const [audience, setAudience] = useState<Audience>(entreprise ? 'entreprise' : 'perso')
  const [ouvert, setOuvert] = useState<BusinessOfferId | null>(entreprise ? 'pro' : null)
  const [nomEntreprise, setNomEntreprise] = useState(entreprise ?? '')

  const perso = audience === 'perso'

  return (
    <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-4 disabled:opacity-70">
      <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Pour qui est l’abonnement ?">
        <AudienceBlock active={perso} onClick={() => { setAudience('perso'); onAudienceChange?.('perso') }} icon={User} title="Pour moi-même" text="Standard, Ultime" />
        <AudienceBlock active={!perso} onClick={() => { setAudience('entreprise'); onAudienceChange?.('entreprise') }} icon={Building2} title="Pour mon entreprise" text="Pro, Data" />
      </div>

      <section
        key={audience}
        aria-labelledby="offre-title"
        className="rise flex flex-col gap-5 overflow-hidden rounded-4xl bg-linear-to-b from-primary via-primary/85 to-deep px-4 pb-4 pt-6 text-deep-foreground shadow-lift"
      >
        <p className="flex items-center justify-center gap-2 font-display text-3xl font-bold">
          Rejoins
          <span className="flex items-center gap-1.5 rounded-2xl bg-deep px-3 py-1.5 shadow-lift">
            {perso ? <Crown className="size-6 text-gold" aria-hidden /> : <Truck className="size-6 text-gold" aria-hidden />}
            {perso ? 'Ultime' : 'Pro'}
          </span>
        </p>

        <div className="grid grid-cols-2 gap-2">
          {perso ? (
            <>
              <BenefitChip icon={BarChart3} label="Statistiques et analyses" />
              <BenefitChip icon={Navigation} label="Itinéraires malins" />
            </>
          ) : (
            <>
              <BenefitChip icon={Truck} label="Demandes de clients" />
              <BenefitChip icon={BarChart3} label="Données de trafic" />
            </>
          )}
        </div>

        <h3 id="offre-title" className="text-balance text-center font-display text-2xl font-bold">
          Choisis ton offre
        </h3>

        <ul className="flex flex-col gap-3">
          {perso
            ? PLANS.map((p) => {
                const extra = PLAN_EXTRAS[p.id]
                const gratuit = p.price === 'Gratuit'
                return (
                  <li key={p.id}>
                    <PlanCard
                      selected={p.id === plan}
                      onClick={() => onSelectPlan(p.id)}
                      ariaPressed
                      title={extra.short}
                      badge={extra.badge}
                      price={p.price}
                      perMonth={!gratuit}
                      note={extra.note}
                    />
                  </li>
                )
              })
            : PRO_OFFERS.map((o) => {
                const extra = OFFER_EXTRAS[o.id]
                return (
                  <li key={o.id}>
                    <PlanCard
                      selected={ouvert === o.id}
                      onClick={() => setOuvert(ouvert === o.id ? null : o.id)}
                      ariaExpanded={ouvert === o.id}
                      title={o.name}
                      badge={extra.badge}
                      price={o.price}
                      perMonth={o.perMonth}
                      note={extra.note}
                    />
                  </li>
                )
              })}
        </ul>
      </section>

      {perso ? (
        <PlanFeatures features={PLANS.find((p) => p.id === plan)?.features ?? []} title={`Inclus dans ${PLAN_EXTRAS[plan].short}`} />
      ) : (
        <>
          {ouvert === 'pro' && (
            <div className="rise flex flex-col gap-3">
              <PlanFeatures features={PRO_OFFERS[0].features} title="Inclus dans Flotte Pro" />
              <form
                className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft"
                onSubmit={(e) => {
                  e.preventDefault()
                  onActiverPro(nomEntreprise)
                }}
              >
                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  Nom de votre entreprise
                  <input
                    className="min-h-12 rounded-2xl bg-muted px-4 text-base outline-none ring-primary placeholder:text-muted-foreground focus-visible:ring-2"
                    value={nomEntreprise}
                    onChange={(e) => setNomEntreprise(e.target.value)}
                    placeholder="Ex. Camara Transport"
                    autoComplete="organization"
                  />
                </label>
                <button
                  type="submit"
                  disabled={nomEntreprise.trim().length < 2}
                  className="flex min-h-12 items-center justify-center rounded-2xl bg-primary font-semibold text-primary-foreground shadow-lift disabled:opacity-50"
                >
                  {proLabel}
                </button>
              </form>
            </div>
          )}
          {ouvert === 'data' && (
            <div className="rise flex flex-col gap-3">
              <PlanFeatures features={PRO_OFFERS[1].features} title="Inclus dans Sila Data" />
              <DataRequestForm />
            </div>
          )}
        </>
      )}
    </fieldset>
  )
}

function BenefitChip({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <span className="flex min-h-16 items-center gap-2.5 rounded-2xl border border-deep-foreground/20 bg-deep-foreground/10 p-3 text-sm font-semibold leading-tight">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-deep text-gold">
        <Icon className="size-5" aria-hidden />
      </span>
      {label}
    </span>
  )
}

function PlanCard({
  selected,
  onClick,
  ariaPressed,
  ariaExpanded,
  title,
  badge,
  price,
  perMonth,
  note,
}: {
  selected: boolean
  onClick: () => void
  ariaPressed?: boolean
  ariaExpanded?: boolean
  title: string
  badge?: string
  price: string
  perMonth: boolean
  note: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ariaPressed ? selected : undefined}
      aria-expanded={ariaExpanded}
      className={cn(
        'flex w-full items-start gap-3 rounded-3xl border-2 bg-deep/90 p-4 text-left transition-colors',
        selected ? 'border-gold' : 'border-deep-foreground/10',
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{title}</span>
          {badge && <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">{badge}</span>}
        </span>
        <span className="font-display text-2xl font-bold">
          {price}
          {perMonth && <span className="text-base font-medium text-deep-foreground/70"> /mois</span>}
        </span>
        <span className="text-pretty text-sm leading-relaxed text-deep-foreground/60">{note}</span>
      </span>
      <span
        className={cn(
          'mt-1 flex size-8 shrink-0 items-center justify-center rounded-full',
          selected ? 'bg-gold text-deep' : 'text-deep-foreground/60',
        )}
        aria-hidden
      >
        {selected ? <Check className="size-4" /> : <ArrowRight className="size-5" />}
      </span>
    </button>
  )
}

function PlanFeatures({ title, features }: { title: string; features: string[] }) {
  return (
    <div className="rise flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
      <p className="font-semibold">{title}</p>
      <ul className="flex flex-col gap-1.5 text-sm">
        {features.map((f) => (
          <li key={f} className="flex items-center gap-2">
            <Check className="size-4 shrink-0 text-primary" aria-hidden /> {f}
          </li>
        ))}
      </ul>
    </div>
  )
}

function AudienceBlock({
  active,
  onClick,
  icon: Icon,
  title,
  text,
}: {
  active: boolean
  onClick: () => void
  icon: LucideIcon
  title: string
  text: string
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        'flex min-h-28 flex-col justify-between gap-3 rounded-3xl p-4 text-left',
        active ? 'bg-primary text-primary-foreground shadow-lift' : 'bg-card text-foreground shadow-soft',
      )}
    >
      <span className={cn('flex size-10 items-center justify-center rounded-2xl', active ? 'bg-primary-foreground/20' : 'bg-accent text-primary')}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span>
        <span className="block font-bold leading-tight">{title}</span>
        <span className={cn('block text-xs', active ? 'text-primary-foreground/80' : 'text-muted-foreground')}>{text}</span>
      </span>
    </button>
  )
}
