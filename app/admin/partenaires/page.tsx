import type { Metadata } from 'next'
import { PartenairesVue } from '@/components/portail/partenaires-vue'

export const metadata: Metadata = { title: 'Partenaires Total' }

export default function PartenairesPage() {
  return <PartenairesVue />
}
