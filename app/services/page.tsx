import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowUpRight, BedDouble, Briefcase, Cross, Fuel, ShoppingBag, TreePalm, Truck, UtensilsCrossed, Wrench } from 'lucide-react'
import { PageHeader } from '@/components/sila/primitives'

export const metadata: Metadata = { title: 'Services — Sila' }

const CATS = [
  { href: '/services/boutique', label: 'Boutique Total', desc: 'Lubrifiants, café, gaz, accessoires', image: '/images/station.webp', icon: ShoppingBag, wide: true },
  { href: '/services/stations', label: 'Stations TotalEnergies', desc: 'Essence, gasoil, services et entretien', image: '/images/total-station.jpg', icon: Fuel, wide: true },
  { href: '/services/annuaire?categorie=Hôtels', label: 'Hôtels', desc: 'Séjours et réceptions', image: '/images/hotel-pool.webp', icon: BedDouble },
  { href: '/services/annuaire?categorie=Restaurants', label: 'Restaurants', desc: 'Manger à Conakry', image: '/images/hotel-business.webp', icon: UtensilsCrossed },
  { href: '/services/annuaire?categorie=Pharmacies', label: 'Pharmacies', desc: 'Autour de vous', image: '/images/pharmacy.webp', icon: Cross },
  { href: '/services/tourisme', label: 'Tourisme', desc: 'Plages, culture, nature', image: '/images/tourisme-plage.webp', icon: TreePalm },
  { href: '/flotte', label: 'Flottes', desc: 'Pour les entreprises', image: '/images/flotte.webp', icon: Briefcase },
  { href: '/services/annuaire?categorie=Garages', label: 'Garages', desc: 'Réparation et entretien', image: '/images/pieces.webp', icon: Wrench },
  { href: '/services/annuaire?categorie=Pièces détachées', label: 'Pièces détachées', desc: 'Vente de pièces', image: '/images/pieces.webp', icon: Wrench },
  { href: '/services/annuaire?categorie=Entreprises de transport', label: 'Entreprises de transport', desc: 'Transport et logistique', image: '/images/flotte.webp', icon: Truck, wide: true },
]

export default function ServicesPage() {
  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader title="Services" subtitle="Tout ce qu’il faut sur votre route" back="/" />
      <p className="px-4 text-sm leading-relaxed text-muted-foreground">
        Les services sont des annuaires gratuits. Ils sont indépendants de votre abonnement.
      </p>
      <ul className="grid grid-cols-2 gap-3 px-4">
        {CATS.map(({ href, label, desc, image, icon: Icon, wide }, i) => (
          <li key={href} className={`rise ${wide ? 'col-span-2' : ''}`} style={{ animationDelay: `${Math.min(i, 5) * 30}ms` }}>
            <Link href={href} className={`relative flex flex-col justify-end overflow-hidden rounded-3xl bg-deep text-deep-foreground shadow-soft transition active:scale-[0.98] ${wide ? 'h-44' : 'h-52'}`}>
              <Image src={image} alt="" fill sizes="(max-width: 448px) 100vw, 448px" className="object-cover" />
              <span className="absolute inset-0 bg-gradient-to-t from-deep/90 via-deep/25 to-transparent" aria-hidden />
              <span className="glass-dark absolute left-3 top-3 flex size-10 items-center justify-center rounded-xl">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="relative flex items-end justify-between gap-2 p-4">
                <span>
                  <span className="block text-lg font-bold leading-tight">{label}</span>
                  <span className="block text-sm text-deep-foreground/80">{desc}</span>
                </span>
                <ArrowUpRight className="size-5 shrink-0" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
