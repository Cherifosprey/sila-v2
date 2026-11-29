import type { Metadata } from 'next'
import { ParametresView } from '@/components/sila/profil/parametres-view'

export const metadata: Metadata = { title: 'Paramètres — Sila' }

export default function ParametresPage() {
  return <ParametresView />
}
