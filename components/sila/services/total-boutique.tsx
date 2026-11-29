import Link from 'next/link'
import { Car, ChevronRight, Coffee, Droplets, Flame, Fuel, Sparkles } from 'lucide-react'
import { PhotoHero } from '@/components/sila/services/service-parts'
import { TotalEnergiesMark } from '@/components/sila/services/total-mark'

const RAYONS = [
  { icon: Droplets, name: 'Lubrifiants Quartz', desc: 'Huiles moteur et vidange', tone: 'text-primary' },
  { icon: Coffee, name: 'Café & snacks', desc: 'Boissons, en-cas, épicerie', tone: 'text-modere' },
  { icon: Flame, name: 'Gaz domestique', desc: 'Bouteilles et recharges', tone: 'text-dense' },
  { icon: Car, name: 'Accessoires auto', desc: 'Essuie-glaces, ampoules, liquides', tone: 'text-fluide' },
  { icon: Sparkles, name: 'Lavage', desc: 'Extérieur et intérieur', tone: 'text-primary' },
]

export function TotalBoutiqueView() {
  return (
    <main className="flex flex-col gap-6 pb-32">
      <PhotoHero image="/images/station.webp" title="Boutique Total" subtitle="Tout pour la route, dans votre station">
        <div className="glass-dark flex items-center gap-3 rounded-2xl p-4">
          <TotalEnergiesMark />
          <p className="text-sm leading-snug text-deep-foreground/90">Produits et services disponibles dans les stations équipées d’une boutique.</p>
        </div>
      </PhotoHero>

      <section aria-labelledby="rayons" className="flex flex-col gap-3 px-4">
        <h2 id="rayons" className="text-lg font-bold">Rayons</h2>
        <ul className="grid grid-cols-2 gap-3">
          {RAYONS.map(({ icon: Icon, name, desc, tone }, i) => (
            <li
              key={name}
              className={`rise flex flex-col overflow-hidden rounded-3xl bg-card shadow-soft ${i === RAYONS.length - 1 ? 'col-span-2' : ''}`}
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <span
                className={`flex w-full items-center justify-center bg-accent ${i === RAYONS.length - 1 ? 'aspect-[2/1]' : 'aspect-[4/3]'}`}
                aria-hidden
              >
                <Icon className={`size-10 ${tone}`} />
              </span>
              <span className="flex flex-col gap-0.5 p-4 pt-3">
                <span className="font-bold leading-tight">{name}</span>
                <span className="text-sm leading-snug text-muted-foreground">{desc}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="text-sm leading-relaxed text-muted-foreground">L’offre peut varier selon la station.</p>
      </section>

      <Link
        href="/services/stations"
        className="mx-4 flex min-h-14 items-center gap-3 rounded-3xl bg-card p-4 shadow-soft transition active:scale-[0.99]"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Fuel className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">Trouver une station</span>
          <span className="block text-sm text-muted-foreground">Carte, carburants disponibles</span>
        </span>
        <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
      </Link>
    </main>
  )
}
