import { redirect } from 'next/navigation'

export default async function NouvelleDemandePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  redirect(`/flotte/transporteurs/${encodeURIComponent(id)}`)
}
