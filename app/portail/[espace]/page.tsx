import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { ConnexionForm } from '@/components/portail/connexion-form'
import { SilaLogo } from '@/components/sila/primitives'
import { sessionCourante } from '@/lib/server/portail/session'
import { ACCUEIL_PAR_ROLE, ROLE_PAR_ESPACE, type Espace } from '@/lib/portail-types'

export const metadata: Metadata = { title: 'Connexion — Sila', robots: { index: false, follow: false } }

const TITRES: Record<Espace, { titre: string; texte: string }> = {
  agent: { titre: 'Espace agent', texte: 'Connectez-vous avec l’identifiant remis par votre responsable Total.' },
  total: { titre: 'Espace Total Admin', texte: 'Gestion des stations Total partenaires de Sila.' },
  sila: { titre: 'Administration Sila', texte: 'Accès réservé à l’équipe Sila.' },
}

export default async function ConnexionPage({
  params,
  searchParams,
}: {
  params: Promise<{ espace: string }>
  searchParams: Promise<{ suite?: string }>
}) {
  const { espace } = await params
  if (!(espace in TITRES)) notFound()
  const e = espace as Espace
  const session = await sessionCourante()
  if (session?.role === ROLE_PAR_ESPACE[e]) redirect(ACCUEIL_PAR_ROLE[session.role])
  const { suite } = await searchParams

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-8 px-5 py-8 lg:max-w-xl lg:justify-center lg:px-0">
      <div className="flex items-center justify-between">
        <Link href="/portail" className="-ml-2 grid size-11 place-items-center rounded-full text-foreground hover:bg-muted" aria-label="Retour au portail">
          <ArrowLeft className="size-5" />
        </Link>
        <SilaLogo tone="dark" subtitle={false} />
        <span className="size-11" aria-hidden />
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="text-balance text-3xl font-bold text-foreground">{TITRES[e].titre}</h1>
        <p className="text-pretty leading-relaxed text-muted-foreground">{TITRES[e].texte}</p>
      </div>
      <ConnexionForm espace={e} suite={suite} />
    </main>
  )
}
