import type { Metadata } from 'next'
import { FinancesView } from '@/components/sila/admin/finances-view'
import { getSeries, getTransactions } from '@/lib/server/admin-extra'

export const metadata: Metadata = { title: 'Finances' }

export default async function FinancesPage() {
  const [transactions, series] = await Promise.all([getTransactions(), getSeries()])
  return <FinancesView transactions={transactions} series={series} />
}
