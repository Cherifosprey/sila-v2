import { DestinationMap } from '@/components/sila/services/destination-map'
export const metadata = { title: 'Itinéraire — SILA' }
export default async function Page({ searchParams }: { searchParams: Promise<{ lat?: string; lng?: string; nom?: string; retour?: string }> }) {
  const p = await searchParams
  const lat = Number(p.lat), lng = Number(p.lng)
  const valide = !!p.lat && !!p.lng && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
  const retour = p.retour && /^\/services(?:\/|$)/.test(p.retour) && !p.retour.includes('\\') ? p.retour : '/services'
  return <DestinationMap destination={valide ? [lat,lng] : null} nom={p.nom?.slice(0,160) || 'Destination'} retour={retour} />
}
