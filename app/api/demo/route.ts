import { NextResponse } from 'next/server'
import { modeDemo } from '@/lib/server/demo'

// État du mode démonstration, sans aucune valeur secrète.
export async function GET() {
  return NextResponse.json(modeDemo())
}
