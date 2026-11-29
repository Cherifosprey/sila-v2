import type { Metadata } from 'next'
import { AdminShell } from '@/components/sila/admin/shell'
import { exigerSession } from '@/lib/server/portail/session'

export const metadata: Metadata = {
  title: { default: 'Administration — Sila', template: '%s — Sila Admin' },
  robots: { index: false, follow: false },
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await exigerSession('super_admin', '/portail/sila')
  return <AdminShell>{children}</AdminShell>
}
