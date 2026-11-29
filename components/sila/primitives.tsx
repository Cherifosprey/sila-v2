import Link from 'next/link'
import { ArrowLeft, Car, ChevronRight, FlaskConical } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ETAT_LABEL, type Etat } from '@/lib/sila-data'

export function SilaMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex size-10 items-center justify-center rounded-xl bg-primary font-display text-2xl font-black italic leading-none text-primary-foreground shadow-lift',
        className,
      )}
    >
      S
    </span>
  )
}

export function SilaLogo({ tone = 'light', subtitle = true, className }: { tone?: 'light' | 'dark'; subtitle?: boolean; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <div className="flex items-center gap-2">
        <SilaMark />
        <span className={cn('font-display text-3xl font-bold tracking-tight', tone === 'light' ? 'text-deep-foreground' : 'text-foreground')}>
          Sila
        </span>
      </div>
      {subtitle && (
        <span className={cn('text-sm', tone === 'light' ? 'text-deep-foreground/85' : 'text-muted-foreground')}>
          La mobilité pour l&apos;Afrique
        </span>
      )}
    </div>
  )
}

const ETAT_STYLE: Record<Etat, string> = {
  fluide: 'bg-fluide-soft text-fluide',
  modere: 'bg-modere-soft text-modere',
  dense: 'bg-dense-soft text-dense',
}

const ETAT_DOT: Record<Etat, string> = {
  fluide: 'bg-fluide',
  modere: 'bg-modere',
  dense: 'bg-dense',
}

export function TrafficBadge({ etat, label, className }: { etat: Etat; label?: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold', ETAT_STYLE[etat], className)}>
      <Car className="size-3.5" aria-hidden />
      {label ?? `Trafic ${ETAT_LABEL[etat].toLowerCase()}`}
    </span>
  )
}

export function EtatDot({ etat, className }: { etat: Etat; className?: string }) {
  return <span aria-hidden className={cn('inline-block size-2.5 shrink-0 rounded-full', ETAT_DOT[etat], className)} />
}

export function DemoBadge({ className, label = 'Données de démonstration' }: { className?: string; label?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground', className)}>
      <FlaskConical className="size-3" aria-hidden />
      {label}
    </span>
  )
}

export function PageHeader({
  title,
  subtitle,
  back,
  icon,
  action,
}: {
  title: string
  subtitle?: string
  back?: string
  icon?: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <header className="pt-safe sticky top-0 z-30 glass border-x-0 border-t-0">
      <div className="flex items-center gap-3 px-4 pb-3 pt-2">
        {back && (
          <Link
            href={back}
            aria-label="Retour"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-destructive text-primary-foreground shadow-soft transition active:scale-95 active:brightness-90"
          >
            <ArrowLeft className="size-6" strokeWidth={2.5} />
          </Link>
        )}
        {icon && (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">{icon}</span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold">{title}</h1>
          {subtitle && <p className="truncate text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
    </header>
  )
}

export function SectionTitle({ title, href, linkLabel = 'Voir tout', className }: { title: string; href?: string; linkLabel?: string; className?: string }) {
  return (
    <div className={cn('flex items-center justify-between gap-2', className)}>
      <h2 className="text-lg font-bold text-balance">{title}</h2>
      {href && (
        <Link href={href} className="flex min-h-11 items-center gap-0.5 text-sm font-semibold text-primary">
          {linkLabel}
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  )
}

export function Chip({ active, children, onClick, className }: { active?: boolean; children: React.ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition active:scale-95',
        active ? 'bg-primary text-primary-foreground shadow-lift' : 'bg-card text-foreground shadow-soft',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon: React.ReactNode
  title: string
  message: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl bg-card px-6 py-10 text-center shadow-soft">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-primary">{icon}</span>
      <h3 className="text-base font-bold">{title}</h3>
      <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{message}</p>
      {action}
    </div>
  )
}

export function ListRow({
  href,
  icon,
  title,
  subtitle,
  trailing,
}: {
  href: string
  icon?: React.ReactNode
  title: string
  subtitle?: string
  trailing?: React.ReactNode
}) {
  return (
    <Link href={href} className="flex min-h-14 items-center gap-3 px-4 py-3 transition active:bg-muted">
      {icon && <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{title}</span>
        {subtitle && <span className="block truncate text-sm text-muted-foreground">{subtitle}</span>}
      </span>
      {trailing}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  )
}

export function PrimaryButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        'flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-base font-semibold text-primary-foreground shadow-lift transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none',
        className,
      )}
      {...props}
    />
  )
}

export function SecondaryButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        'flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-accent px-6 text-base font-semibold text-accent-foreground transition active:scale-[0.98]',
        className,
      )}
      {...props}
    />
  )
}
