import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { PageHeader } from '@/components/sila/primitives'
import { PrevisionDetail } from '@/components/sila/previsions/prevision-detail'
import { PREVISIONS, getPrevision } from '@/lib/sila-previsions'

export function generateStaticParams() {
  return PREVISIONS.map((p) => ({ id: p.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const p = getPrevision(id)
  return { title: p ? `Axe ${p.id} · ${p.depart} → ${p.arrivee} — Sila` : 'Prévision — Sila' }
}

export default async function PrevisionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const p = getPrevision(id)
  if (!p) notFound()

  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader title={`${p.depart} ↔ ${p.arrivee}`} subtitle={`Axe ${p.id}${p.via ? ` · via ${p.via}` : ''}`} back="/previsions" />
      <Suspense fallback={<div className="mx-4 h-96 animate-pulse rounded-3xl bg-muted" />}>
        <PrevisionDetail key={p.id} prevision={p} />
      </Suspense>
    </main>
  )
}
