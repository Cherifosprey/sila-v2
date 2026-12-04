import { NextResponse } from 'next/server'
import { listerEtablissements } from '@/lib/server/etablissements'

// Annuaire public : uniquement des fiches publiées, avec leur source.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  try {
    const etablissements = await listerEtablissements({
      categorie: searchParams.get('categorie') ?? undefined,
      q: searchParams.get('q') ?? undefined,
    })
    return NextResponse.json({ etablissements })
  } catch {
    return NextResponse.json({ erreur: 'Annuaire momentanément indisponible.' }, { status: 503 })
  }
}
