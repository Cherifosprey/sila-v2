import { notFound } from 'next/navigation'
import { Info, MapPin } from 'lucide-react'
import { LIEUX, getLieu } from '@/lib/sila-data'
import { DemoBadge } from '@/components/sila/primitives'
import { DetailGallery, DetailSheet, InfoRow, StickyActions } from '@/components/sila/services/service-parts'
import { PlaceMap } from '@/components/sila/services/place-map'

export function generateStaticParams() {
  return LIEUX.map((l) => ({ id: l.id }))
}

export default async function LieuDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const l = getLieu(id)
  if (!l) notFound()

  return (
    <main>
      <DetailGallery images={[l.image]} alt={l.name} back="/services/tourisme" />
      <DetailSheet>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">{l.categorie}</span>
            <DemoBadge />
          </div>
          <h1 className="font-display text-3xl font-bold">{l.name}</h1>
        </div>
        <p className="text-base leading-relaxed text-muted-foreground">{l.description}</p>
        <section className="rounded-3xl bg-card px-3 shadow-soft">
          <InfoRow icon={<MapPin className="size-5" />} label="Accès" value={l.adresse} />
          <InfoRow icon={<Info className="size-5" />} label="Informations pratiques" value={l.infos} />
        </section>
        <div className="relative h-48 overflow-hidden rounded-3xl shadow-soft">
          <PlaceMap position={l.position} label={l.name} kind="lieu" />
        </div>
      </DetailSheet>
      <StickyActions mapsTo={`/services/itineraire?lat=${l.position[0]}&lng=${l.position[1]}&nom=${encodeURIComponent(l.name)}`} />
    </main>
  )
}
