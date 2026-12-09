import { notFound } from 'next/navigation'
import { Check, MapPin } from 'lucide-react'
import { HOTELS, getHotel } from '@/lib/sila-data'
import { DemoBadge } from '@/components/sila/primitives'
import { DetailGallery, DetailSheet, InfoRow, PendingNote, StickyActions } from '@/components/sila/services/service-parts'
import { PlaceMap } from '@/components/sila/services/place-map'

export function generateStaticParams() {
  return HOTELS.map((h) => ({ id: h.id }))
}

export default async function HotelDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const h = getHotel(id)
  if (!h) notFound()

  return (
    <main>
      <DetailGallery images={h.gallery} alt={h.name} back="/services/hotels" />
      <DetailSheet>
        <div className="flex flex-col gap-1.5">
          <DemoBadge className="self-start" />
          <h1 className="font-display text-2xl font-bold">{h.name}</h1>
          <ul className="flex flex-wrap gap-1.5">
            {h.categories.map((c) => (
              <li key={c} className="rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">{c}</li>
            ))}
          </ul>
        </div>
        <p className="leading-relaxed text-muted-foreground">{h.description}</p>
        <section className="rounded-3xl bg-card px-3 shadow-soft">
          <InfoRow icon={<MapPin className="size-5" />} label="Localisation" value={`${h.quartier}, Conakry · ${h.distance.toLocaleString('fr-FR')} km`} />
        </section>
        {h.equipements.length > 0 && <section className="flex flex-col gap-2">
          <h2 className="font-bold">Équipements</h2>
          <ul className="grid grid-cols-2 gap-2">
            {h.equipements.map((e) => (
              <li key={e} className="flex min-h-11 items-center gap-2 rounded-2xl bg-card px-3 text-sm font-medium shadow-soft">
                <Check className="size-4 text-fluide" aria-hidden /> {e}
              </li>
            ))}
          </ul>
        </section>}
        <div className="relative h-44 overflow-hidden rounded-3xl shadow-soft">
          <PlaceMap position={h.position} label={h.name} kind="hotel" />
        </div>
        <PendingNote>Tarifs, disponibilités et réservation seront affichés dès que l’établissement aura validé sa fiche.</PendingNote>
      </DetailSheet>
      <StickyActions mapsTo={`/services/itineraire?lat=${h.position[0]}&lng=${h.position[1]}&nom=${encodeURIComponent(h.name)}`} />
    </main>
  )
}
