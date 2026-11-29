import type { Metadata } from 'next'
import { NotificationsView } from '@/components/sila/admin/notifications-view'
import { getNotifications, getUsersAdmin } from '@/lib/server/admin-extra'

export const metadata: Metadata = { title: 'Notifications' }

export default async function NotificationsPage() {
  const [historique, users] = await Promise.all([getNotifications(), getUsersAdmin()])
  return <NotificationsView historique={historique} users={users} />
}
