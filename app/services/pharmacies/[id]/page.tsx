import { notFound } from 'next/navigation'
import { Clock, MapPin, ShieldQuestion } from 'lucide-react'
import { PHARMACIES } from '@/lib/sila-data'
import { DemoBadge } from '@/components/sila/primitives'
import { DetailGallery, DetailSheet, InfoRow, PendingNote, StickyActions } from '@/components/sila/services/service-parts'
import { PlaceMap } from '@/components/sila/services/place-map'

export function generateStaticParams() {
  return PHARMACIES.map((p) => ({ id: p.id }))
}

export default async function PharmacieDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const p = PHARMACIES.find((x) => x.id === id)
  if (!p) notFound()
  const quartier = p.quartier

  return (
    <main>
      <DetailGallery images={['/images/pharmacy.webp']} alt={p.name} back="/services/pharmacies" />
      <DetailSheet>
        <div className="flex flex-col gap-1.5">
          <DemoBadge className="self-start" />
          <h1 className="font-display text-2xl font-bold">{p.name}</h1>
        </div>
        <section className="rounded-3xl bg-card px-3 shadow-soft">
          <InfoRow icon={<MapPin className="size-5" />} label="Adresse" value={`${p.adresse} · ${p.distance.toLocaleString('fr-FR')} km`} />
          <InfoRow icon={<Clock className="size-5" />} label="Horaires" value={p.horaires} />
          <InfoRow icon={<ShieldQuestion className="size-5" />} label="Pharmacie de garde" value="Non vérifiée" />
        </section>
        <div className="relative h-44 overflow-hidden rounded-3xl shadow-soft">
          <PlaceMap position={p.position} label={p.name} kind="pharmacie" />
        </div>
        <PendingNote>Le statut de garde et le contact seront affichés uniquement après vérification officielle.</PendingNote>
      </DetailSheet>
      <StickyActions mapsTo={`/services/itineraire?lat=${p.position[0]}&lng=${p.position[1]}&nom=${encodeURIComponent(p.name)}`} />
    </main>
  )
}
