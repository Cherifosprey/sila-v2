import type { Metadata } from 'next'
import { ProProfil } from '@/components/sila/flotte/pro/pro-profil'

export const metadata: Metadata = { title: 'Profil transporteur — Flotte Pro — Sila' }

export default function ProProfilPage() {
  return <ProProfil />
}
