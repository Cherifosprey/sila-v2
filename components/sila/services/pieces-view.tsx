'use client'

import { useState } from 'react'
import { BellRing, Check, Cog, Disc3, Droplets, Lightbulb, Wrench } from 'lucide-react'
import { PhotoHero } from '@/components/sila/services/service-parts'

const FAMILLES = [
  { label: 'Moteur', icon: Cog },
  { label: 'Freinage', icon: Disc3 },
  { label: 'Pneumatiques', icon: Disc3 },
  { label: 'Lubrifiants', icon: Droplets },
  { label: 'Éclairage', icon: Lightbulb },
  { label: 'Entretien', icon: Wrench },
]

export function PiecesView() {
  const [notified, setNotified] = useState(false)
  return (
    <main className="flex flex-col gap-6 pb-32">
      <PhotoHero image="/images/pieces.webp" title="Pièces détachées" subtitle="Trouvez la bonne pièce pour votre véhicule">
        <span className="self-start rounded-full bg-gold px-3 py-1.5 text-sm font-bold text-deep">Bientôt disponible</span>
      </PhotoHero>

      <section className="flex flex-col gap-3 px-4">
        <h2 className="text-lg font-bold">Ce qui arrive</h2>
        <p className="leading-relaxed text-muted-foreground">
          Recherchez des pièces compatibles avec vos véhicules enregistrés, auprès de vendeurs référencés à Conakry.
        </p>
        <ul className="grid grid-cols-3 gap-2.5">
          {FAMILLES.map(({ label, icon: Icon }) => (
            <li key={label} className="flex h-24 flex-col items-center justify-center gap-2 rounded-2xl bg-card text-center opacity-80 shadow-soft">
              <Icon className="size-6 text-primary" aria-hidden />
              <span className="text-xs font-semibold">{label}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="px-4">
        <button
          type="button"
          onClick={() => setNotified(true)}
          disabled={notified}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-primary-foreground shadow-lift transition active:scale-[0.98] disabled:bg-fluide"
        >
          {notified ? <Check className="size-5" aria-hidden /> : <BellRing className="size-5" aria-hidden />}
          {notified ? 'Vous serez prévenu à l’ouverture' : 'Me prévenir à l’ouverture'}
        </button>
      </div>
    </main>
  )
}
