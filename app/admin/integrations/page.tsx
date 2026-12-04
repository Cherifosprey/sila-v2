import type { Metadata } from 'next'
import { IntegrationsView } from '@/components/sila/admin/integrations-view'
import { etatIntegrations } from '@/lib/server/integrations-etat'

export const metadata: Metadata = { title: 'Intégrations API' }
export const dynamic = 'force-dynamic'

export default async function IntegrationsPage() {
  return <IntegrationsView initial={await etatIntegrations()} />
}
