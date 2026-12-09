import { notFound } from 'next/navigation'
import { Clock, Fuel, MapPin, MessageSquare, Phone } from 'lucide-react'
import { STATIONS } from '@/lib/sila-data'
import { DemoBadge } from '@/components/sila/primitives'
import { DetailGallery, DetailSheet, InfoRow, PendingNote, StickyActions } from '@/components/sila/services/service-parts'
import { PlaceMap } from '@/components/sila/services/place-map'
import { TotalEnergiesMark } from '@/components/sila/services/total-mark'

export function generateStaticParams() {
  return STATIONS.map((s) => ({ id: s.id }))
}

export default async function StationDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const s = STATIONS.find((x) => x.id === id)
  if (!s) notFound()

  return (
    <main>
      <DetailGallery images={['/images/total-station.jpg', '/images/total-station.jpg']} alt={s.name} back="/services/stations" />
      <DetailSheet>
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <TotalEnergiesMark />
            <DemoBadge />
          </div>
          <h1 className="font-display text-2xl font-bold">{s.name}</h1>
        </div>
        <section className="rounded-3xl bg-card px-3 shadow-soft">
          <InfoRow icon={<MapPin className="size-5" />} label="Adresse" value={`${s.adresse} · ${s.distance.toLocaleString('fr-FR')} km`} />
          <InfoRow icon={<Clock className="size-5" />} label="Horaires" value={s.horaires} />
          <InfoRow icon={<Phone className="size-5" />} label="Contact" value={s.telephone} />
        </section>
        <div className="relative h-44 overflow-hidden rounded-3xl shadow-soft">
          <PlaceMap position={s.position} label={s.name} kind="station" />
        </div>
        <section className="flex flex-col gap-2">
          <h2 className="font-bold">Carburants</h2>
          <div className="flex gap-2">
            {s.carburants.map((c) => (
              <span key={c} className="flex min-h-11 items-center gap-2 rounded-2xl bg-card px-4 text-sm font-semibold shadow-soft">
                <Fuel className="size-4 text-primary" aria-hidden />
                {c}
              </span>
            ))}
          </div>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="font-bold">Services</h2>
          <ul className="flex flex-wrap gap-2">
            {s.services.map((sv) => (
              <li key={sv} className="rounded-xl bg-accent px-3 py-2 text-sm font-medium text-accent-foreground">{sv}</li>
            ))}
          </ul>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="flex items-center gap-2 font-bold">
            <MessageSquare className="size-4" aria-hidden /> Avis
          </h2>
          <PendingNote>Aucun avis vérifié pour cette station. Les avis apparaîtront dès leur publication par les utilisateurs.</PendingNote>
        </section>
      </DetailSheet>
      <StickyActions phone={s.telephone} mapsTo={`/services/itineraire?lat=${s.position[0]}&lng=${s.position[1]}&nom=${encodeURIComponent(s.name)}`} />
    </main>
  )
}
