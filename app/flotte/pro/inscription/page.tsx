import type { Metadata } from 'next'
import { ProInscription } from '@/components/sila/flotte/pro/pro-inscription'

export const metadata: Metadata = { title: 'Inscription Flotte Pro — Sila' }

export default function InscriptionProPage() {
  return <ProInscription />
}
