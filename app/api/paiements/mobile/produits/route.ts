import { NextResponse } from 'next/server'
import { identifiantSession } from '@/lib/server/auth'
import { produits, type Plateforme } from '@/lib/server/achats-mobile'

// Identifiants publics des produits d'abonnement créés dans les consoles.
// Ce ne sont pas des secrets : les montants et les droits restent côté serveur.
export async function GET(req: Request) {
  const id = await identifiantSession()
  if (!id) return NextResponse.json({ erreur: 'Session expirée.' }, { status: 401 })

  const plateforme: Plateforme = new URL(req.url).searchParams.get('plateforme') === 'ios' ? 'ios' : 'android'
  return NextResponse.json({ plateforme, produits: produits(plateforme) })
}
