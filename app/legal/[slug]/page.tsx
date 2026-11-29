import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageHeader } from '@/components/sila/primitives'
import { LegalDocument } from '@/components/sila/legal/legal-document'
import { DOCUMENTS, trouverDocument } from '@/lib/sila-legal'

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return DOCUMENTS.map((d) => ({ slug: d.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doc = trouverDocument((await params).slug)
  return { title: doc ? `${doc.titre} — Sila` : 'Informations légales — Sila' }
}

export default async function LegalDocumentPage({ params }: Props) {
  const doc = trouverDocument((await params).slug)
  if (!doc) notFound()
  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader title={doc.titre} back="/legal" />
      <LegalDocument doc={doc} />
    </main>
  )
}
