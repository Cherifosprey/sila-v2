'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { Compass, MapPin } from 'lucide-react'
import { Chip, DemoBadge, EmptyState } from '@/components/sila/primitives'
import { PhotoHero } from '@/components/sila/services/service-parts'
import { LIEUX, TOURISME_CATEGORIES } from '@/lib/sila-data'

export function TourismeView() {
  const [cat, setCat] = useState<string | null>(null)
  const list = cat ? LIEUX.filter((l) => l.categorie === cat) : LIEUX
  const [first, ...rest] = list

  return (
    <main className="flex flex-col gap-5 pb-32">
      <PhotoHero image="/images/tourisme-plage.webp" title="Tourisme" subtitle="Plages, monuments et nature de Guinée" />

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4" role="group" aria-label="Catégories">
        <Chip active={cat === null} onClick={() => setCat(null)}>Tout</Chip>
        {TOURISME_CATEGORIES.map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>
        ))}
      </div>

      <div className="flex items-center justify-between px-4">
        <h2 className="text-lg font-bold">À découvrir</h2>
        <DemoBadge />
      </div>

      {!first ? (
        <div className="px-4">
          <EmptyState icon={<Compass className="size-6" />} title="Bientôt ici" message="Aucun lieu référencé dans cette catégorie pour le moment." />
        </div>
      ) : (
        <div className="flex flex-col gap-3 px-4">
          <LieuCard lieu={first} tall />
          <div className="grid grid-cols-2 gap-3">
            {rest.map((l) => (
              <LieuCard key={l.id} lieu={l} />
            ))}
          </div>
        </div>
      )}
    </main>
  )
}

function LieuCard({ lieu, tall }: { lieu: (typeof LIEUX)[number]; tall?: boolean }) {
  return (
    <Link href={`/services/tourisme/${lieu.id}`} className={`relative flex flex-col justify-end overflow-hidden rounded-3xl bg-deep text-deep-foreground shadow-soft transition active:scale-[0.98] ${tall ? 'h-72' : 'h-56'}`}>
      <Image src={lieu.image} alt={lieu.name} fill sizes="(max-width: 448px) 100vw, 448px" className="object-cover" />
      <span className="absolute inset-0 bg-gradient-to-t from-deep/90 via-transparent to-transparent" aria-hidden />
      <span className="glass-dark absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold">{lieu.categorie}</span>
      <span className="relative flex flex-col gap-0.5 p-4">
        <span className={`font-bold leading-tight ${tall ? 'font-display text-2xl' : 'text-base'}`}>{lieu.name}</span>
        <span className="flex items-center gap-1 text-xs text-deep-foreground/80">
          <MapPin className="size-3.5" aria-hidden /> {lieu.adresse}
        </span>
      </span>
    </Link>
  )
}
