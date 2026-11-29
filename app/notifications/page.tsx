import type { Metadata } from 'next'
import { NotificationsView } from '@/components/sila/profil/notifications-view'

export const metadata: Metadata = { title: 'Notifications — Sila' }

export default function NotificationsPage() {
  return <NotificationsView />
}
