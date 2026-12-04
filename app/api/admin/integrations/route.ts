import { NextResponse } from 'next/server'
import { identiteAdministrateur } from '@/lib/server/admin-acces'
import { etatIntegrations } from '@/lib/server/integrations-etat'

export const dynamic = 'force-dynamic'

// État des intégrations API pour le back-office (jamais de clé en clair).
export async function GET() {
  if (!(await identiteAdministrateur())) {
    return NextResponse.json({ erreur: 'Accès refusé.' }, { status: 403 })
  }
  return NextResponse.json(await etatIntegrations())
}
