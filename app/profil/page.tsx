import type { Metadata } from 'next'
import { ProfilView } from '@/components/sila/profil/profil-view'

export const metadata: Metadata = { title: 'Mon profil — Sila' }

export default function ProfilPage() {
  return <ProfilView />
}
