import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import { ChevronRight, Info, MapPin } from 'lucide-react'
import { DemoBadge } from '@/components/sila/primitives'
import { PhotoHero } from '@/components/sila/services/service-parts'
import { PHARMACIES } from '@/lib/sila-data'

export const metadata: Metadata = { title: 'Pharmacies — Sila' }

export default function PharmaciesPage() {
  return (
    <main className="flex flex-col gap-5 pb-32">
      <PhotoHero image="/images/pharmacy.webp" title="Pharmacies" subtitle="Les pharmacies autour de vous" />

      <div className="mx-4 flex items-start gap-3 rounded-2xl bg-modere/15 p-4">
        <Info className="mt-0.5 size-5 shrink-0 text-modere" aria-hidden />
        <p className="text-sm leading-relaxed">
          Les pharmacies de garde ne sont pas encore vérifiées. Aucune information de garde n’est affichée tant qu’elle n’est pas confirmée officiellement.
        </p>
      </div>

      <div className="flex items-center justify-between px-4">
        <h2 className="text-lg font-bold">À proximité</h2>
        <DemoBadge />
      </div>

      <ul className="flex flex-col gap-3 px-4">
        {PHARMACIES.map((p) => (
          <li key={p.id}>
            <Link href={`/services/pharmacies/${p.id}`} className="flex items-center gap-3 rounded-3xl bg-card p-3 shadow-soft transition active:scale-[0.99]">
              <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl">
                <Image src="/images/pharmacy.webp" alt="" fill sizes="80px" className="object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{p.name}</span>
                <span className="flex items-center gap-1 truncate text-sm text-muted-foreground">
                  <MapPin className="size-3.5 shrink-0" aria-hidden /> {p.adresse}
                </span>
                <span className="mt-1 flex items-center gap-2 text-sm">
                  <span className="font-semibold">{p.distance.toLocaleString('fr-FR')} km</span>
                  <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">Non vérifiée</span>
                </span>
              </span>
              <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
