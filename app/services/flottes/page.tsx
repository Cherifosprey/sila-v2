import Link from 'next/link'
import type { Metadata } from 'next'
import { BarChart3, MapPinned, Route, Truck, Users } from 'lucide-react'
import { PhotoHero } from '@/components/sila/services/service-parts'
import { PRO_OFFERS } from '@/lib/sila-data'

export const metadata: Metadata = { title: 'Flottes — Sila' }

const FEATURES = [
  { icon: Users, title: 'Trouvez un transporteur', desc: 'Comparez les entreprises de transport inscrites sur Sila et leurs zones desservies.' },
  { icon: Route, title: 'Envoyez une demande', desc: 'Départ, arrivée, marchandise, date : la demande part directement au transporteur choisi.' },
  { icon: BarChart3, title: 'Recevez un tarif', desc: 'Le transporteur vous propose un prix, vous acceptez ou refusez, et vous échangez par messages.' },
  { icon: MapPinned, title: 'Suivez la livraison', desc: 'Statut en temps réel : acceptée, en cours, livrée.' },
]

export default function FlottesPage() {
  return (
    <main className="flex flex-col gap-6 pb-32">
      <PhotoHero image="/images/flotte.webp" title="Sila Flottes" subtitle="La mobilité de votre entreprise, maîtrisée" />

      <section className="flex flex-col gap-3 px-4">
        <h2 className="text-lg font-bold">Pour les entreprises et transporteurs</h2>
        <ul className="flex flex-col gap-2.5">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <li key={title} className="flex gap-3 rounded-3xl bg-card p-4 shadow-soft">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block font-bold">{title}</span>
                <span className="block text-sm leading-relaxed text-muted-foreground">{desc}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3 px-4">
        <h2 className="text-lg font-bold">Nos offres professionnelles</h2>
        {PRO_OFFERS.map((o, i) => (
          <article key={o.id} className={`flex flex-col gap-3 rounded-3xl p-5 shadow-soft ${i === 0 ? 'bg-deep text-deep-foreground' : 'bg-card'}`}>
            <div className="flex items-center gap-3">
              <span className={`flex size-11 items-center justify-center rounded-2xl ${i === 0 ? 'bg-primary text-primary-foreground' : 'bg-accent text-primary'}`}>
                <Truck className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="font-bold">{o.name}</h3>
                <p className={`text-sm ${i === 0 ? 'text-deep-foreground/75' : 'text-muted-foreground'}`}>{o.detail}</p>
              </div>
            </div>
            <p className="font-display text-2xl font-bold">
              {o.price} {o.perMonth && <span className="text-sm font-medium opacity-70">/ mois</span>}
            </p>
          </article>
        ))}
        <Link href="/flotte" className="flex min-h-13 items-center justify-center rounded-2xl bg-primary font-semibold text-primary-foreground shadow-lift transition active:scale-[0.98]">
          Trouver un transporteur
        </Link>
        <Link href="/flotte/pro" className="flex min-h-12 items-center justify-center rounded-2xl bg-accent font-semibold text-primary">
          Je suis transporteur (Flotte Pro)
        </Link>
      </section>
    </main>
  )
}
