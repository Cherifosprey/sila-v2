import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronRight, FileText } from 'lucide-react'
import { PageHeader } from '@/components/sila/primitives'
import { DOCUMENTS } from '@/lib/sila-legal'

export const metadata: Metadata = { title: 'Informations légales — Sila' }

export default function LegalPage() {
  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader title="Informations légales" back="/parametres" />
      <ul className="mx-4 divide-y divide-border overflow-hidden rounded-3xl bg-card shadow-soft">
        <li>
          <Link href="/legal/suppression-compte" className="flex min-h-16 items-center gap-3 px-4 py-3 active:bg-muted">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-dense/10 text-dense">
              <FileText className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Supprimer mon compte</span>
              <span className="block text-sm text-muted-foreground">Demande en ligne, sans installer l&apos;application</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
        {DOCUMENTS.map((d) => (
          <li key={d.slug}>
            <Link href={`/legal/${d.slug}`} className="flex min-h-16 items-center gap-3 px-4 py-3 active:bg-muted">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <FileText className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{d.titre}</span>
                <span className="block text-sm text-muted-foreground">{d.resume}</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <p className="px-5 text-sm leading-relaxed text-muted-foreground">
        Les champs surlignés sont en cours de finalisation par l&apos;éditeur.
      </p>
    </main>
  )
}
