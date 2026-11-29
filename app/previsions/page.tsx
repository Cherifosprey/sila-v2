import type { Metadata } from 'next'
import { PrevisionsList } from '@/components/sila/previsions/previsions-list'

export const metadata: Metadata = {
  title: 'Prévisions par axe — Sila',
  description: 'Prévisions estimatives de trafic sur les axes de Conakry, sens aller et retour.',
}

export default function PrevisionsPage() {
  return <PrevisionsList />
}
