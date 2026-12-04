import type { Metadata } from 'next'
import { Annuaire } from '@/components/sila/services/annuaire'
import { CATEGORIES_ETABLISSEMENTS, type CategorieEtablissement } from '@/lib/etablissements-types'

export const metadata: Metadata = { title: 'Annuaire des établissements — Sila' }

export default async function AnnuairePage({ searchParams }: { searchParams: Promise<{ categorie?: string }> }) {
  const { categorie } = await searchParams
  const initiale = CATEGORIES_ETABLISSEMENTS.find((c) => c === categorie) as CategorieEtablissement | undefined
  return <Annuaire categorieInitiale={initiale} />
}
