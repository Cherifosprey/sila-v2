import type { Metadata } from 'next'
import { VehiculesView } from '@/components/sila/profil/vehicules-view'

export const metadata: Metadata = { title: 'Mes véhicules — Sila' }

export default function VehiculesPage() {
  return <VehiculesView />
}
