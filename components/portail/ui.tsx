'use client'

import { useState } from 'react'
import { Check, Copy, Loader2, LogOut, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { appel, dateHeure } from '@/lib/portail-client'
import type { CodeRemis } from '@/lib/portail-types'

export function Champ({
  label,
  aide,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; aide?: string }) {
  return (
    <label className={cn('flex flex-col gap-1.5', className)}>
      <span className="text-sm font-medium text-foreground">{label}</span>
      <input
        {...props}
        className="h-12 rounded-xl border border-input bg-card px-4 text-base text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
      {aide && <span className="text-sm text-muted-foreground">{aide}</span>}
    </label>
  )
}

export function Selection({
  label,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <select
        {...props}
        className="h-12 rounded-xl border border-input bg-card px-3 text-base text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
      >
        {children}
      </select>
    </label>
  )
}

type Variante = 'primaire' | 'secondaire' | 'danger' | 'fantome'
const VARIANTES: Record<Variante, string> = {
  primaire: 'bg-primary text-primary-foreground hover:bg-primary/90',
  secondaire: 'bg-secondary text-secondary-foreground hover:bg-accent',
  danger: 'bg-dense-soft text-dense hover:bg-dense/15',
  fantome: 'text-muted-foreground hover:bg-muted hover:text-foreground',
}

export function Bouton({
  variante = 'primaire',
  charge,
  className,
  children,
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; charge?: boolean }) {
  return (
    <button
      {...props}
      disabled={disabled || charge}
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTES[variante],
        className,
      )}
    >
      {charge && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export function Carte({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn('rounded-2xl border border-border bg-card p-4', className)}>{children}</section>
}

export function Pastille({ ton, children }: { ton: 'ok' | 'alerte' | 'neutre' | 'info'; children: React.ReactNode }) {
  const tons = {
    ok: 'bg-fluide-soft text-fluide',
    alerte: 'bg-dense-soft text-dense',
    neutre: 'bg-muted text-muted-foreground',
    info: 'bg-accent text-accent-foreground',
  }
  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', tons[ton])}>{children}</span>
}

export function Onglets<T extends string>({
  valeur,
  options,
  onChange,
}: {
  valeur: T
  options: { id: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div role="tablist" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
      {options.map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={valeur === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            'min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition',
            valeur === o.id ? 'bg-deep text-deep-foreground' : 'bg-card text-muted-foreground ring-1 ring-border',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Erreur({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-xl bg-dense-soft px-4 py-3 text-sm text-dense">
      {message}
    </p>
  )
}

export function Vide({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">{children}</p>
}

export function CodeRemisDialog({ code, onClose }: { code: CodeRemis | null; onClose: () => void }) {
  const [copie, setCopie] = useState(false)
  if (!code) return null
  const texte = `Identifiant : ${code.identifiant}\nCode : ${code.code}`
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-deep/50 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="code-titre">
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-3xl bg-card p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id="code-titre" className="text-lg font-bold text-foreground">
            Code à transmettre
          </h2>
          <button onClick={onClose} className="-m-2 grid size-11 place-items-center rounded-full text-muted-foreground hover:bg-muted" aria-label="Fermer">
            <X className="size-5" />
          </button>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Ce code n&apos;est affiché qu&apos;une seule fois. Transmettez-le en main propre ou par appel. Il expire le {dateHeure(code.expireLe)}.
        </p>
        <dl className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
          <div>
            <dt className="text-xs text-muted-foreground">Identifiant</dt>
            <dd className="font-mono text-lg font-semibold text-foreground">{code.identifiant}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Code d&apos;activation</dt>
            <dd className="font-mono text-2xl font-bold tracking-widest text-primary">{code.code}</dd>
          </div>
        </dl>
        <Bouton
          variante="secondaire"
          onClick={async () => {
            await navigator.clipboard.writeText(texte).catch(() => {})
            setCopie(true)
          }}
        >
          {copie ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copie ? 'Copié' : 'Copier'}
        </Bouton>
        <Bouton onClick={onClose}>J&apos;ai transmis le code</Bouton>
      </div>
    </div>
  )
}

export function MotDePasseForm() {
  const [etat, setEtat] = useState<{ charge: boolean; erreur: string | null; ok: boolean }>({ charge: false, erreur: null, ok: false })
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        if (f.get('nouveau') !== f.get('confirmation')) {
          setEtat({ charge: false, erreur: 'Les deux mots de passe ne correspondent pas.', ok: false })
          return
        }
        setEtat({ charge: true, erreur: null, ok: false })
        try {
          await appel('/api/portail/mot-de-passe', 'POST', { actuel: f.get('actuel'), nouveau: f.get('nouveau') })
          window.location.reload()
        } catch (err) {
          setEtat({ charge: false, erreur: (err as Error).message, ok: false })
        }
      }}
    >
      <Champ label="Mot de passe actuel" name="actuel" type="password" autoComplete="current-password" required />
      <Champ label="Nouveau mot de passe" name="nouveau" type="password" autoComplete="new-password" minLength={10} required aide="10 caractères minimum, avec une lettre et un chiffre." />
      <Champ label="Confirmer" name="confirmation" type="password" autoComplete="new-password" required />
      <Erreur message={etat.erreur} />
      <Bouton type="submit" charge={etat.charge}>
        Changer le mot de passe
      </Bouton>
      <p className="text-sm text-muted-foreground">Vos autres sessions seront fermées.</p>
    </form>
  )
}

export function Deconnexion({ espace }: { espace: 'sila' | 'total' | 'agent' }) {
  const [charge, setCharge] = useState(false)
  return (
    <Bouton
      variante="fantome"
      charge={charge}
      onClick={async () => {
        setCharge(true)
        await appel('/api/portail/deconnexion', 'POST').catch(() => {})
        window.location.href = `/portail/${espace}`
      }}
      aria-label="Se déconnecter"
    >
      <LogOut className="size-4" aria-hidden />
      <span className="hidden sm:inline">Déconnexion</span>
    </Bouton>
  )
}
