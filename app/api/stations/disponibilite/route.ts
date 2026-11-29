import { NextResponse } from 'next/server'
import { disponibilitesPubliques } from '@/lib/server/portail/service'

export async function GET() {
  try {
    return NextResponse.json(await disponibilitesPubliques(), {
      headers: { 'Cache-Control': 'public, max-age=15, stale-while-revalidate=30' },
    })
  } catch (e) {
    console.error('[disponibilite]', e)
    return NextResponse.json({}, { status: 503 })
  }
}
