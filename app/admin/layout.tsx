import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AdminShell } from '@/components/sila/admin/shell'
import { lireSession, telephoneNational } from '@/lib/server/auth'
import { sessionCourante } from '@/lib/server/portail/session'

export const metadata: Metadata = {
  title: { default: 'Administration — Sila', template: '%s — Sila Admin' },
  robots: { index: false, follow: false },
}

// Le back-office lit la session et la base à chaque requête : jamais prérendu
// au build (sinon le build exige une base joignable).
export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Deux accès au back-office : la session Sila (compte administrateur) et la
  // session du portail Sila (super administrateur TotalEnergies).
  const compte = await lireSession()
  if (compte?.role === 'admin') {
    return (
      <AdminShell
        utilisateur={{ nom: compte.nom || 'Administrateur Sila', telephone: telephoneNational(compte.telephone) }}
      >
        {children}
      </AdminShell>
    )
  }

  const portail = await sessionCourante()
  if (portail?.role === 'super_admin') {
    return (
      <AdminShell
        utilisateur={{
          nom: `${portail.prenom} ${portail.nom}`.trim() || 'Super Admin',
          telephone: portail.identifiant,
        }}
      >
        {children}
      </AdminShell>
    )
  }

  redirect('/connexion-admin')
}
