'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { CheckCheck, Plus, Radio } from 'lucide-react'
import { PageHeader } from '@/components/sila/primitives'
import { Composer } from '@/components/sila/infos/composer'
import { InfoCard } from '@/components/sila/infos/info-card'
import { useInfos } from '@/components/sila/infos/use-infos'
import { CATEGORIE_STYLE } from '@/components/sila/infos/categories'
import { CATEGORIES, type CategorieId } from '@/lib/sila-infos'
import { cn } from '@/lib/utils'

export function InfosView() {
  const { infos, isLoading, error, publier, confirmer, signaler } = useInfos()
  const params = useSearchParams()
  const [filtre, setFiltre] = useState<CategorieId | 'tout'>('tout')
  const [ouvert, setOuvert] = useState(params.get('publier') === '1')
  const [publie, setPublie] = useState(false)
  const [maintenant, setMaintenant] = useState(() => Date.now())

  useEffect(() => {
    const t = setInterval(() => setMaintenant(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!publie) return
    const t = setTimeout(() => setPublie(false), 4000)
    return () => clearTimeout(t)
  }, [publie])

  const fermer = useCallback(() => setOuvert(false), [])
  const visibles = infos.filter((i) => filtre === 'tout' || i.categorie === filtre)

  return (
    <>
      <PageHeader title="SILA INFOS" subtitle="Informations de la communauté, en direct" back="/" icon={<Radio className="size-5" />} />

      <main className="flex flex-col gap-4 pb-32">
        <div className="no-scrollbar -mb-1 flex gap-2 overflow-x-auto px-4 pt-4" role="group" aria-label="Filtrer par catégorie">
          {[{ id: 'tout' as const, label: 'Tout' }, ...CATEGORIES].map((c) => {
            const actif = filtre === c.id
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={actif}
                onClick={() => setFiltre(c.id)}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition active:scale-95',
                  actif ? 'bg-deep text-deep-foreground' : 'bg-card text-foreground shadow-soft',
                )}
              >
                {c.id !== 'tout' && (() => {
                  const Icon = CATEGORIE_STYLE[c.id].icon
                  return <Icon className="size-4" aria-hidden />
                })()}
                {c.label}
              </button>
            )
          })}
        </div>

        {publie && (
          <p role="status" className="mx-4 flex items-center gap-2 rounded-2xl bg-fluide-soft px-4 py-3 text-sm font-semibold text-fluide">
            <CheckCheck className="size-4 shrink-0" aria-hidden />
            Publiée. Merci d&apos;informer la communauté.
          </p>
        )}

        <section aria-label="Informations en cours" className="flex flex-col gap-3 px-4">
          {isLoading &&
            [0, 1, 2].map((i) => <div key={i} className="h-40 animate-pulse rounded-3xl bg-card shadow-soft" aria-hidden />)}

          {error && !isLoading && (
            <p role="alert" className="rounded-3xl bg-card p-5 text-center text-sm text-muted-foreground shadow-soft">
              Impossible de charger les informations. Vérifiez votre connexion, la liste se met à jour automatiquement.
            </p>
          )}

          {!isLoading && !error && visibles.length === 0 && (
            <div className="flex flex-col items-center gap-2 rounded-3xl bg-card p-8 text-center shadow-soft">
              <h2 className="text-lg font-bold">Rien à signaler</h2>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
                Aucune information en cours dans cette catégorie. Soyez le premier à informer la communauté.
              </p>
            </div>
          )}

          {visibles.map((info) => (
            <InfoCard key={info.id} info={info} maintenant={maintenant} onConfirmer={confirmer} onSignaler={signaler} />
          ))}
        </section>

        <p className="px-8 text-center text-xs leading-relaxed text-muted-foreground text-pretty">
          Toutes les publications sont anonymes et signées « Communauté SILA ». Confirmez ce que vous constatez, signalez ce qui est faux.
        </p>
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-28 z-20 mx-auto flex max-w-md justify-end px-4">
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="pointer-events-auto inline-flex min-h-14 items-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground shadow-lift transition active:scale-95"
        >
          <Plus className="size-5" aria-hidden />
          Publier
        </button>
      </div>

      <Composer
        open={ouvert}
        onClose={fermer}
        onPublier={async (info) => {
          await publier(info)
          setPublie(true)
        }}
      />
    </>
  )
}
