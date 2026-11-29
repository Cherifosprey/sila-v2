import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { PartenairesVue } from '@/components/portail/partenaires-vue'
import { sessionCourante } from '@/lib/server/portail/session'

export const metadata: Metadata = { title: 'Partenaires Total' }

// Cet écran pilote le portail TotalEnergies : il exige la session du portail.
// Un administrateur Sila (session sila_session) est renvoyé au tableau de bord.
export const dynamic = 'force-dynamic'

export default async function PartenairesPage() {
  const session = await sessionCourante()
  if (session?.role !== 'super_admin') redirect('/admin')
  return <PartenairesVue />
}
