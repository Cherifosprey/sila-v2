import { NextResponse } from 'next/server'
import { catalogueStore } from '@/lib/server/flotte-store'

export async function GET() {
  const store = await catalogueStore()
  return NextResponse.json(await store.catalogue(), {
    headers: { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=600' },
  })
}
