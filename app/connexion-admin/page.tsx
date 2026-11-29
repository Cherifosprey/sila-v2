import type { Metadata } from 'next'
import { ConnexionAdminForm } from '@/components/sila/admin/connexion-admin-form'

export const metadata: Metadata = { title: 'Connexion administrateur — Sila', robots: { index: false, follow: false } }

export default function ConnexionAdminPage() {
  return <ConnexionAdminForm />
}
