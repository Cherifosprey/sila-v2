'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { Check, Send } from 'lucide-react'
import { ETAPES, STATUTS, depuis, initiales, type DemandeStatut, type Message, type Transporteur } from '@/lib/sila-flotte'
import { cn } from '@/lib/utils'

export const inputClass =
  'min-h-12 w-full rounded-2xl bg-muted px-4 text-base text-foreground outline-none ring-primary placeholder:text-muted-foreground focus-visible:ring-2'

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold">
        {label}
        {hint && <span className="font-normal text-muted-foreground"> · {hint}</span>}
      </label>
      {children}
    </div>
  )
}

export function StatutBadge({ statut, cote = 'pro', className }: { statut: DemandeStatut; cote?: 'pro' | 'client'; className?: string }) {
  const s = STATUTS[statut]
  return (
    <span className={cn('inline-flex min-h-7 shrink-0 items-center rounded-full px-3 text-xs font-semibold', s.className, className)}>
      {cote === 'pro' ? s.label : s.labelClient}
    </span>
  )
}

export function TransporteurLogo({ transporteur, size = 'md' }: { transporteur: Pick<Transporteur, 'nom' | 'logo'>; size?: 'md' | 'lg' }) {
  const dim = size === 'lg' ? 'size-16 rounded-3xl text-xl' : 'size-12 rounded-2xl text-base'
  if (transporteur.logo) {
    return (
      <span className={cn('relative shrink-0 overflow-hidden bg-muted', dim)}>
        <Image src={transporteur.logo} alt={`Logo ${transporteur.nom}`} fill sizes="64px" className="object-cover" unoptimized />
      </span>
    )
  }
  return (
    <span aria-hidden className={cn('flex shrink-0 items-center justify-center bg-deep font-bold text-deep-foreground', dim)}>
      {initiales(transporteur.nom)}
    </span>
  )
}

export function Progression({ statut }: { statut: DemandeStatut }) {
  if (statut === 'refusee') return null
  const courant = statut === 'tarif-propose' ? ETAPES.indexOf('attente-client') : ETAPES.indexOf(statut)
  return (
    <ol className="flex flex-col gap-0" aria-label="Avancement de la demande">
      {ETAPES.map((etape, i) => {
        const fait = i < courant
        const actuel = i === courant
        return (
          <li key={etape} className="flex items-start gap-3">
            <span className="flex flex-col items-center">
              <span
                className={cn(
                  'flex size-6 items-center justify-center rounded-full text-xs font-bold',
                  fait ? 'bg-primary text-primary-foreground' : actuel ? 'bg-primary/15 text-primary ring-2 ring-primary' : 'bg-muted text-muted-foreground',
                )}
              >
                {fait ? <Check className="size-3.5" aria-hidden /> : i + 1}
              </span>
              {i < ETAPES.length - 1 && <span className={cn('h-5 w-0.5', fait ? 'bg-primary' : 'bg-muted')} aria-hidden />}
            </span>
            <span className={cn('pt-0.5 text-sm', actuel ? 'font-bold text-foreground' : fait ? 'text-foreground' : 'text-muted-foreground')}>
              {STATUTS[etape].label}
              {actuel && <span className="sr-only"> (étape actuelle)</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export function Messagerie({
  messages,
  moi,
  nomAutre,
  onEnvoyer,
  desactive,
}: {
  messages: Message[]
  moi: 'client' | 'transporteur'
  nomAutre: string
  onEnvoyer: (texte: string) => void
  desactive?: boolean
}) {
  const [texte, setTexte] = useState('')
  const finRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    finRef.current?.scrollIntoView({ block: 'nearest' })
  }, [messages.length])

  const envoyer = () => {
    const t = texte.trim()
    if (!t) return
    onEnvoyer(t)
    setTexte('')
  }

  return (
    <section aria-labelledby="messagerie-titre" className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
      <h2 id="messagerie-titre" className="font-bold">
        Messages avec {nomAutre}
      </h2>
      <div className="flex max-h-80 flex-col gap-2 overflow-y-auto" aria-live="polite">
        {messages.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Aucun message pour le moment.</p>}
        {messages.map((m) => {
          const mien = m.auteur === moi
          return (
            <div key={m.id} className={cn('flex max-w-[85%] flex-col gap-0.5', mien ? 'self-end items-end' : 'self-start items-start')}>
              <p className={cn('rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed', mien ? 'rounded-br-md bg-primary text-primary-foreground' : 'rounded-bl-md bg-muted text-foreground')}>
                {m.texte}
              </p>
              <span className="px-1 text-xs text-muted-foreground">{depuis(m.date)}</span>
            </div>
          )
        })}
        <div ref={finRef} />
      </div>
      {!desactive && (
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            envoyer()
          }}
        >
          <label htmlFor="message-texte" className="sr-only">
            Votre message
          </label>
          <textarea
            id="message-texte"
            rows={1}
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                e.preventDefault()
                envoyer()
              }
            }}
            placeholder="Écrire un message…"
            className={cn(inputClass, 'max-h-32 resize-none py-3 leading-6')}
          />
          <button
            type="submit"
            disabled={!texte.trim()}
            aria-label="Envoyer le message"
            className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lift transition active:scale-95 disabled:opacity-40 disabled:shadow-none"
          >
            <Send className="size-5" aria-hidden />
          </button>
        </form>
      )}
    </section>
  )
}

export function DetailLigne({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border py-3 last:border-b-0">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-[15px] leading-relaxed">{children}</dd>
    </div>
  )
}

export function Chargement() {
  return <div className="mx-4 mt-6 h-40 animate-pulse rounded-3xl bg-muted" aria-label="Chargement" />
}
