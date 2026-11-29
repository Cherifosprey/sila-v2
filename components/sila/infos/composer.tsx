'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ShieldCheck, X } from 'lucide-react'
import { CATEGORIE_STYLE } from '@/components/sila/infos/categories'
import {
  AUTEUR_PUBLIC,
  CATEGORIES,
  MAX_CARACTERES,
  categorie,
  dureesAutorisees,
  type CategorieId,
  type DureeId,
  type NouvelleInfo,
} from '@/lib/sila-infos'
import { QUARTIERS_RELIES } from '@/lib/sila-route-planner'
import { cn } from '@/lib/utils'

type Props = { open: boolean; onClose: () => void; onPublier: (info: NouvelleInfo) => Promise<void> }

export function Composer({ open, onClose, onPublier }: Props) {
  const ids = { texte: useId(), lieu: useId(), erreur: useId() }
  const [cat, setCat] = useState<CategorieId | null>(null)
  const [texte, setTexte] = useState('')
  const [lieu, setLieu] = useState('')
  const [duree, setDuree] = useState<DureeId>('1h')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const panneau = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const precedent = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const fermer = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', fermer)
    panneau.current?.focus()
    return () => {
      document.body.style.overflow = precedent
      window.removeEventListener('keydown', fermer)
    }
  }, [open, onClose])

  if (!open) return null

  const choisirCategorie = (id: CategorieId) => {
    setCat(id)
    setDuree(categorie(id)!.dureeDefaut)
    setErreur('')
  }

  const restants = MAX_CARACTERES - texte.length
  const pret = cat && lieu && texte.trim().length > 0

  const publier = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cat || !lieu) return
    setEnvoi(true)
    setErreur('')
    try {
      await onPublier({ categorie: cat, texte, lieu, duree })
      setCat(null)
      setTexte('')
      setLieu('')
      onClose()
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Une erreur est survenue.')
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button type="button" aria-label="Fermer" tabIndex={-1} onClick={onClose} className="absolute inset-0 bg-deep/50 backdrop-blur-sm" />
      <div
        ref={panneau}
        role="dialog"
        aria-modal="true"
        aria-labelledby="composer-titre"
        tabIndex={-1}
        className="rise relative flex max-h-[92dvh] w-full max-w-md flex-col overflow-y-auto rounded-t-[2rem] bg-card p-5 pb-safe outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="composer-titre" className="text-xl font-bold">
              Publier une info
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
              <ShieldCheck className="size-4 text-fluide" aria-hidden />
              Anonyme · publiée comme « {AUTEUR_PUBLIC} »
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-foreground transition active:scale-95">
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={publier} className="mt-5 flex flex-col gap-5">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold">Catégorie</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => {
                const { icon: Icon, solid } = CATEGORIE_STYLE[c.id]
                const actif = cat === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={actif}
                    onClick={() => choisirCategorie(c.id)}
                    className={cn(
                      'inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition active:scale-95',
                      actif ? solid : 'bg-muted text-foreground',
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                    {c.label}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-2">
            <label htmlFor={ids.texte} className="text-sm font-semibold">
              Que se passe-t-il ?
            </label>
            <textarea
              id={ids.texte}
              value={texte}
              maxLength={MAX_CARACTERES}
              rows={3}
              onChange={(e) => {
                setTexte(e.target.value)
                setErreur('')
              }}
              aria-describedby={erreur ? ids.erreur : undefined}
              placeholder="Ex. Embouteillage important au rond-point, comptez 20 minutes."
              className="w-full resize-none rounded-2xl bg-muted px-4 py-3 text-base leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p className={cn('text-right text-sm tabular-nums', restants <= 20 ? 'font-semibold text-dense' : 'text-muted-foreground')} aria-live="polite">
              {restants} caractère{restants > 1 ? 's' : ''} restant{restants > 1 ? 's' : ''}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={ids.lieu} className="text-sm font-semibold">
              Où ?
            </label>
            <select
              id={ids.lieu}
              value={lieu}
              onChange={(e) => setLieu(e.target.value)}
              className={cn('min-h-12 w-full rounded-2xl bg-muted px-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring', lieu ? 'text-foreground' : 'text-muted-foreground')}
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

          {cat && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-semibold">Valable pendant</legend>
              <div className="flex flex-wrap gap-2">
                {dureesAutorisees(cat).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={duree === d.id}
                    onClick={() => setDuree(d.id)}
                    className={cn(
                      'min-h-11 rounded-full px-4 text-sm font-semibold transition active:scale-95',
                      duree === d.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground',
                    )}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {erreur && (
            <p id={ids.erreur} role="alert" className="rounded-2xl bg-dense-soft px-4 py-3 text-sm font-medium text-dense">
              {erreur}
            </p>
          )}

          <button
            type="submit"
            disabled={!pret || envoi}
            className="min-h-14 rounded-full bg-primary text-base font-bold text-primary-foreground shadow-lift transition active:scale-[0.98] disabled:opacity-50 disabled:shadow-none"
          >
            {envoi ? 'Publication…' : 'Publier maintenant'}
          </button>
        </form>
      </div>
    </div>
  )
}
