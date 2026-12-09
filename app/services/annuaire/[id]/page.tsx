import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Clock, Globe, MapPin, MessageCircle, Navigation, Phone, ShieldCheck, Store } from 'lucide-react'
import { PageHeader } from '@/components/sila/primitives'
import { PlaceMap } from '@/components/sila/services/place-map'
import { etablissementParId } from '@/lib/server/etablissements'
import { type LatLng } from '@/lib/sila-data'
import { lienTelephone, lienWhatsApp } from '@/lib/etablissements-types'

export const metadata: Metadata = { title: 'Fiche établissement — Sila' }

export default async function EtablissementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const e = await etablissementParId(id)
  if (!e) notFound()

  const position: LatLng = [e.lat, e.lng]
  const nonRenseigne = 'Non renseigné'

  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader title={e.nom} subtitle={e.categorie} back="/services/annuaire" icon={<Store className="size-5" aria-hidden />} />

      {e.photoUrl && e.photoCredit && /^https:\/\//.test(e.photoUrl) && <figure className="mx-4 overflow-hidden rounded-3xl bg-card shadow-soft"><img src={e.photoUrl} alt={e.nom} className="h-56 w-full object-cover" loading="lazy" /><figcaption className="p-2 text-xs text-muted-foreground">{e.photoCredit}</figcaption></figure>}
      <section className="mx-4 flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft">
        <div className="flex items-start gap-3">
          <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-3xl bg-accent text-primary">
            <Store className="size-7" />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-balance text-lg font-bold leading-snug">{e.nom}</h1>
            <p className="text-sm text-muted-foreground">{e.categorie}</p>
            <span className="self-start rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
              {e.statut === 'partenaire' ? 'Partenaire SILA' : 'Établissement référencé'}
            </span>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {e.description ?? 'Description non renseignée. Informations vérifiables disponibles ci-dessous.'}
        </p>
        <ul className="flex flex-col gap-2 text-sm">
          <Info icon={<MapPin className="size-4" />} label="Adresse" value={[e.adresse, e.quartier, e.commune].filter(Boolean).join(', ') || nonRenseigne} />
          <Info icon={<Clock className="size-4" />} label="Horaires" value={e.horaires || nonRenseigne} />
          <Info icon={<Phone className="size-4" />} label="Téléphone" value={e.telephone || nonRenseigne} />
          {e.siteWeb && <Info icon={<Globe className="size-4" />} label="Site web" value={e.siteWeb} href={e.siteWeb} />}
        </ul>
        <div className="flex flex-wrap gap-2">
          {e.telephone && (
            <a href={lienTelephone(e.telephone)} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-4 font-semibold text-primary-foreground">
              <Phone className="size-5" aria-hidden /> Appeler
            </a>
          )}
          {e.whatsapp && (
            <a href={lienWhatsApp(e.whatsapp)} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-fluide/15 px-4 font-semibold text-fluide">
              <MessageCircle className="size-5" aria-hidden /> WhatsApp
            </a>
          )}
          <Link
            href={`/services/itineraire?lat=${e.lat}&lng=${e.lng}&nom=${encodeURIComponent(e.nom)}&retour=${encodeURIComponent(`/services/annuaire/${e.id}`)}`}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-accent px-4 font-semibold text-accent-foreground"
          >
            <Navigation className="size-5" aria-hidden /> Itinéraire
          </Link>
        </div>
      </section>

      <div className="mx-4 h-56 overflow-hidden rounded-3xl shadow-soft">
        <PlaceMap position={position} label={e.nom} kind="lieu" />
      </div>

      <p className="mx-4 flex items-start gap-2 rounded-2xl bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          Source : {e.source}
          {e.sourceUrl ? (
            <>
              {' '}·{' '}
              <a href={e.sourceUrl} target="_blank" rel="noreferrer" className="underline">
                fiche d’origine
              </a>
            </>
          ) : null}
          {e.verifieLe ? ` · vérifié le ${new Date(e.verifieLe).toLocaleDateString('fr-FR')}` : ' · date de vérification non renseignée'}.
          {!(e.photoUrl && e.photoCredit) && ' Aucune photographie documentée pour cet établissement.'}
        </span>
      </p>
    </main>
  )
}

function Info({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: string; href?: string }) {
  return (
    <li className="flex items-start gap-2">
      <span className="mt-0.5 text-muted-foreground" aria-hidden>{icon}</span>
      <span className="min-w-0">
        <span className="text-muted-foreground">{label} : </span>
        {href ? (
          <a href={href} target="_blank" rel="noreferrer" className="break-all font-medium underline">
            {value}
          </a>
        ) : (
          <span className="font-medium">{value}</span>
        )}
      </span>
    </li>
  )
}
