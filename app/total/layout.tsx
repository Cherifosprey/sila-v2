import type { Metadata } from 'next'
import { EnteteEspace } from '@/components/portail/entete'
import { exigerSession } from '@/lib/server/portail/session'

export const metadata: Metadata = { title: 'Espace Total Admin — Sila', robots: { index: false, follow: false } }

export default async function TotalLayout({ children }: { children: React.ReactNode }) {
  const s = await exigerSession('total_admin', '/portail/total')
  return (
    <div className="min-h-dvh bg-background">
      <EnteteEspace titre="Total Admin" nom={`${s.prenom} ${s.nom}`} espace="total" />
      <main className="mx-auto w-full max-w-6xl px-4 py-5 lg:px-8 lg:py-8">{children}</main>
    </div>
  )
}
