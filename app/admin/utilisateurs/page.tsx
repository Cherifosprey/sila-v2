import type { Metadata } from 'next'
import { UsersView } from '@/components/sila/admin/users-view'
import { getEvenements } from '@/lib/admin-data'
import { getTransactions, getUsersAdmin } from '@/lib/admin-extra'

export const metadata: Metadata = { title: 'Utilisateurs' }

export default async function UtilisateursPage() {
  const [users, transactions, events] = await Promise.all([getUsersAdmin(), getTransactions(), getEvenements()])
  return <UsersView users={users} transactions={transactions} events={events} />
}
