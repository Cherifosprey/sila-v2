import { OFFRE_PRIX_GNF } from '@/lib/admin-data'

// Parcours d'inscription : l'offre choisie ne doit jamais être demandée deux fois.
export function destinationApresInscription(plan: 'standard' | 'ultime', entreprise?: string | null) {
  if (entreprise?.trim()) return '/flotte/pro/inscription'
  return plan === 'ultime' ? '/abonnements/paiement' : '/'
}

export async function ouvrirPaiementUltime(requete: typeof fetch = fetch): Promise<string> {
  const r = await requete('/api/paiements/initier', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ offre: 'ultime' }),
  })
  const d = await r.json().catch(() => ({})) as { url?: unknown; montant?: unknown; erreur?: unknown }
  if (!r.ok) throw new Error(typeof d.erreur === 'string' ? d.erreur : 'Le paiement est momentanément indisponible.')
  if (typeof d.url !== 'string' || d.montant !== OFFRE_PRIX_GNF.ultime) throw new Error('Le paiement retourné est incomplet ou le montant est incorrect.')
  let url: URL
  try { url = new URL(d.url) } catch { throw new Error('Adresse de paiement invalide.') }
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Adresse de paiement non sécurisée.')
  return url.href
}
