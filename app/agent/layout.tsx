import type { Metadata } from 'next'
import { EnteteEspace } from '@/components/portail/entete'
import { exigerSession } from '@/lib/server/portail/session'

export const metadata: Metadata = { title: 'Espace agent — Sila', robots: { index: false, follow: false } }

export default async function AgentLayout({ children }: { children: React.ReactNode }) {
  const s = await exigerSession('agent', '/portail/agent')
  return (
    <div className="min-h-dvh bg-background">
      <EnteteEspace titre="Espace agent" nom={`${s.prenom} ${s.nom} · ${s.identifiant}`} espace="agent" largeur="max-w-4xl" />
      <main className="mx-auto w-full max-w-md px-4 py-5 md:max-w-4xl lg:px-8 lg:py-8">{children}</main>
    </div>
  )
}
