import type { Metadata } from 'next'
import { SecuriteView } from '@/components/sila/admin/securite-view'
import { getSecurite } from '@/lib/server/admin-extra'

export const metadata: Metadata = { title: 'Sécurité' }

export default async function SecuritePage() {
  return <SecuriteView {...(await getSecurite())} />
}
