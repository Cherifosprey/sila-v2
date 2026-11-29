'use client'

import { useState } from 'react'
import { CheckCheck, Clock, Flag, MapPin, ThumbsUp, Users } from 'lucide-react'
import { CATEGORIE_STYLE } from '@/components/sila/infos/categories'
import { AUTEUR_PUBLIC, SEUIL_CONFIRMEE, categorie, tempsRelatif, validiteRestante, type InfoPublique } from '@/lib/sila-infos'
import { cn } from '@/lib/utils'

type Props = {
  info: InfoPublique
  maintenant: number
  onConfirmer: (id: string) => Promise<void>
  onSignaler: (id: string) => Promise<void>
}

export function InfoCard({ info, maintenant, onConfirmer, onSignaler }: Props) {
  const [demandeSignalement, setDemandeSignalement] = useState(false)
  const [occupe, setOccupe] = useState(false)
  const cat = categorie(info.categorie)!
  const { icon: Icon, tone } = CATEGORIE_STYLE[info.categorie]
  const confirmee = info.confirmations >= SEUIL_CONFIRMEE

  const agir = async (action: () => Promise<void>) => {
    setOccupe(true)
    try {
      await action()
    } catch {
    } finally {
      setOccupe(false)
      setDemandeSignalement(false)
    }
  }

  return (
    <article className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
      <header className="flex items-center justify-between gap-3">
        <span className={cn('inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold', tone)}>
          <Icon className="size-4" aria-hidden />
          {cat.label}
        </span>
        <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
          {confirmee && (
            <span className="inline-flex items-center gap-1 font-semibold text-fluide">
              <CheckCheck className="size-4" aria-hidden />
              Confirmée
            </span>
          )}
          <time dateTime={info.creeLe} className="truncate">
            {tempsRelatif(info.creeLe, maintenant)}
          </time>
        </div>
      </header>

      <p className="text-base leading-relaxed text-pretty">{info.texte}</p>

      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <MapPin className="size-4 shrink-0" aria-hidden />
          {info.lieu}
        </li>
        <li className="flex items-center gap-1.5">
          <Clock className="size-4 shrink-0" aria-hidden />
          {validiteRestante(info.expireLe, maintenant)}
        </li>
      </ul>

      <footer className="flex items-center justify-between gap-2 border-t border-border pt-3">
        {demandeSignalement ? (
          <div className="flex w-full items-center justify-between gap-2" role="group" aria-label="Confirmer le signalement">
            <p className="text-sm font-medium">Signaler cette info ?</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDemandeSignalement(false)}
                className="min-h-11 rounded-full px-4 text-sm font-semibold text-muted-foreground transition active:scale-95"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={occupe}
                onClick={() => agir(() => onSignaler(info.id))}
                className="min-h-11 rounded-full bg-dense px-4 text-sm font-semibold text-primary-foreground transition active:scale-95 disabled:opacity-60"
              >
                Signaler
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
              <Users className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{AUTEUR_PUBLIC}</span>
            </p>
            <div className="flex shrink-0 items-center gap-1">
              {!info.estMienne && (
                <button
                  type="button"
                  disabled={occupe || info.confirmeParMoi}
                  aria-pressed={info.confirmeParMoi}
                  onClick={() => agir(() => onConfirmer(info.id))}
                  className={cn(
                    'inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition active:scale-95',
                    info.confirmeParMoi ? 'bg-primary text-primary-foreground' : 'bg-secondary text-accent-foreground',
                  )}
                >
                  <ThumbsUp className="size-4" aria-hidden />
                  {info.confirmeParMoi ? 'Confirmée' : 'Confirmer'}
                  <span className="tabular-nums opacity-80">{info.confirmations}</span>
                </button>
              )}
              {info.estMienne && <span className="px-3 text-sm tabular-nums text-muted-foreground">{info.confirmations} confirmation{info.confirmations > 1 ? 's' : ''}</span>}
              {!info.estMienne && (
                <button
                  type="button"
                  disabled={info.signaleParMoi}
                  onClick={() => setDemandeSignalement(true)}
                  aria-label={info.signaleParMoi ? 'Information déjà signalée' : 'Signaler cette information'}
                  className="flex size-11 items-center justify-center rounded-full text-muted-foreground transition active:scale-95 disabled:opacity-40"
                >
                  <Flag className={cn('size-4', info.signaleParMoi && 'fill-current')} aria-hidden />
                </button>
              )}
            </div>
          </>
        )}
      </footer>
    </article>
  )
}
