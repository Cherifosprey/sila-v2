'use client'

import Link from 'next/link'
import { ChevronRight, Plus } from 'lucide-react'
import { CATEGORIE_STYLE } from '@/components/sila/infos/categories'
import { useInfos } from '@/components/sila/infos/use-infos'
import { AUTEUR_PUBLIC, categorie, tempsRelatif } from '@/lib/sila-infos'

export function InfosHeroCard() {
  const { infos, isLoading } = useInfos()
  const derniere = infos[0]
  const Icon = derniere ? CATEGORIE_STYLE[derniere.categorie].icon : null

  return (
    <div className="flex items-stretch gap-2 px-5 pt-5">
      <Link
        href="/infos"
        className="glass-dark flex min-h-20 min-w-0 flex-1 items-center gap-3 rounded-3xl py-3 pl-3 pr-2 text-deep-foreground transition active:scale-[0.98]"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-deep-foreground/15">
          {Icon ? <Icon className="size-5" aria-hidden /> : <span className="size-2.5 rounded-full bg-fluide" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-deep-foreground/75">
            <span className="size-2 shrink-0 rounded-full bg-fluide" aria-hidden />
            SILA INFOS{infos.length > 0 && <span className="font-medium normal-case tracking-normal"> · {infos.length} en cours</span>}
          </p>
          {derniere ? (
            <>
              <p className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug">{derniere.texte}</p>
              <p className="mt-0.5 truncate text-xs text-deep-foreground/70">
                {categorie(derniere.categorie)!.label} · {derniere.lieu} · {tempsRelatif(derniere.creeLe)}
              </p>
            </>
          ) : (
            <p className="mt-0.5 text-sm font-semibold leading-snug">
              {isLoading ? 'Chargement des infos…' : `Aucune info pour le moment. ${AUTEUR_PUBLIC}`}
            </p>
          )}
        </div>
        <ChevronRight className="size-5 shrink-0 text-deep-foreground/70" aria-hidden />
      </Link>
      <Link
        href="/infos?publier=1"
        aria-label="Publier une information"
        className="flex w-14 shrink-0 items-center justify-center rounded-3xl bg-card text-primary shadow-lift transition active:scale-95"
      >
        <Plus className="size-6" aria-hidden />
      </Link>
    </div>
  )
}
