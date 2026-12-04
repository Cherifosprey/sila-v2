import type { Metadata } from 'next'
import { FinancesView } from '@/components/sila/admin/finances-view'
import { getSeries, getTransactions } from '@/lib/server/admin-extra'
import { verifierPaiementsEnAttente } from '@/lib/server/paiements'

export const metadata: Metadata = { title: 'Finances' }
export const dynamic = 'force-dynamic'

export default async function FinancesPage() {
  // Revérifie auprès de Chap Chap Pay les paiements restés en attente.
  await verifierPaiementsEnAttente().catch(() => {})
  const [transactions, series] = await Promise.all([getTransactions(), getSeries()])
  return <FinancesView transactions={transactions} series={series} />
}
