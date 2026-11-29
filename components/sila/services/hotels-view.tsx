'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { BedDouble, MapPin } from 'lucide-react'
import { Chip, DemoBadge, EmptyState } from '@/components/sila/primitives'
import { PhotoHero } from '@/components/sila/services/service-parts'
import { HOTEL_CATEGORIES, HOTELS } from '@/lib/sila-data'

export function HotelsView() {
  const [cat, setCat] = useState<string | null>(null)
  const list = cat ? HOTELS.filter((h) => h.categories.includes(cat)) : HOTELS

  return (
    <main className="flex flex-col gap-5 pb-32">
      <PhotoHero image="/images/hotel-pool.webp" title="Hôtels" subtitle="Séjours, affaires et détente à Conakry" />

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4" role="group" aria-label="Catégories d’hôtels">
        <Chip active={cat === null} onClick={() => setCat(null)}>Tous</Chip>
        {HOTEL_CATEGORIES.map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>
        ))}
      </div>

      <div className="flex items-center justify-between px-4">
        <h2 className="text-lg font-bold">{list.length} établissement{list.length > 1 ? 's' : ''}</h2>
        <DemoBadge />
      </div>

      <ul className="flex flex-col gap-4 px-4">
        {list.length === 0 && (
          <li>
            <EmptyState icon={<BedDouble className="size-6" />} title="Aucun résultat" message="Aucun hôtel référencé dans cette catégorie pour le moment." />
          </li>
        )}
        {list.map((h, i) => (
          <li key={h.id} className="rise" style={{ animationDelay: `${Math.min(i, 5) * 30}ms` }}>
            <Link href={`/services/hotels/${h.id}`} className="block overflow-hidden rounded-3xl bg-card shadow-soft transition active:scale-[0.99]">
              <div className="relative h-52">
                <Image src={h.image} alt={h.name} fill sizes="(max-width: 448px) 100vw, 448px" className="object-cover" />
                <ul className="absolute bottom-3 left-3 flex gap-1.5">
                  {h.categories.slice(0, 2).map((c) => (
                    <li key={c} className="glass rounded-full px-2.5 py-1 text-xs font-semibold">{c}</li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col gap-1 p-4">
                <h3 className="text-lg font-bold">{h.name}</h3>
                <p className="flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="size-4" aria-hidden /> {h.quartier} · {h.distance.toLocaleString('fr-FR')} km
                </p>
                <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{h.description}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
