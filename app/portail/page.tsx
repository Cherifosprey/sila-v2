import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronRight, Fuel, ShieldCheck, Store } from 'lucide-react'
import { SilaLogo } from '@/components/sila/primitives'

export const metadata: Metadata = {
  title: 'Portail professionnel — Sila',
  robots: { index: false, follow: false },
}

const ESPACES = [
  { href: '/portail/agent', titre: 'Agent de station', texte: 'Mettre à jour le carburant et traiter les commandes.', icon: Fuel },
  { href: '/portail/total', titre: 'Total Admin', texte: 'Gérer les stations, les agents et la Boutique.', icon: Store },
  { href: '/portail/sila', titre: 'Administration Sila', texte: 'Réservé à l’équipe Sila.', icon: ShieldCheck },
]

export default function PortailPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-8 px-5 py-10 lg:max-w-5xl lg:justify-center lg:gap-10 lg:px-8">
      <SilaLogo tone="dark" subtitle={false} />
      <div className="flex flex-col gap-2">
        <h1 className="text-balance text-3xl font-bold text-foreground">Portail professionnel</h1>
        <p className="text-pretty leading-relaxed text-muted-foreground">Choisissez votre espace. Chaque compte n&apos;ouvre que l&apos;espace qui lui est attribué.</p>
      </div>
      <nav className="flex flex-col gap-3 lg:grid lg:grid-cols-3 lg:gap-5" aria-label="Espaces">
        {ESPACES.map(({ href, titre, texte, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 transition hover:border-primary lg:flex-col lg:items-start lg:gap-5 lg:p-6"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-surface text-primary lg:size-14">
              <Icon className="size-6" aria-hidden />
            </span>
            <span className="flex flex-1 flex-col gap-0.5 lg:gap-1.5">
              <span className="font-semibold text-foreground lg:text-lg">{titre}</span>
              <span className="text-sm leading-relaxed text-muted-foreground">{texte}</span>
            </span>
            <ChevronRight className="size-5 text-muted-foreground lg:hidden" aria-hidden />
          </Link>
        ))}
      </nav>
      <Link href="/" className="text-center text-sm font-medium text-primary">
        Retour à l&apos;application Sila
      </Link>
    </main>
  )
}
