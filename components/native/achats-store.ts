'use client'

// Accès aux achats intégrés natifs (Google Play Billing / StoreKit 2).
// Sur le web, le plugin est absent : les fonctions renvoient undefined et
// l'interface Chap Chap Pay existante reste la seule voie de paiement.

export type AchatNatif = { transactionId: string; produit: string }

type PluginAchats = {
  acheter?: (options: { produit: string }) => Promise<{ transactionId?: string; produit?: string; statut?: string }>
  restaurer?: () => Promise<{ achats?: AchatNatif[] }>
}

type PontNatif = { isNativePlatform?: () => boolean; getPlatform?: () => string; Plugins?: Record<string, unknown> }

const pont = (): PontNatif | undefined => (typeof window === 'undefined' ? undefined : (window as unknown as { Capacitor?: PontNatif }).Capacitor)

function plugin(): PluginAchats | undefined {
  const p = pont()
  if (!p?.isNativePlatform?.()) return undefined
  return p.Plugins?.Achats as PluginAchats | undefined
}

export const achatsStoreDisponibles = () => Boolean(plugin()?.acheter)

export const plateformeStore = (): 'android' | 'ios' =>
  pont()?.getPlatform?.() === 'ios' ? 'ios' : 'android'

export async function acheterSurStore(produit: string) {
  try {
    const resultat = await plugin()?.acheter?.({ produit })
    return resultat ?? null
  } catch (erreur) {
    const motif = erreur instanceof Error ? erreur.message : String(erreur)
    return { statut: 'erreur', motif } as { statut: string; motif: string }
  }
}

export async function restaurerSurStore(): Promise<AchatNatif[]> {
  try {
    const resultat = await plugin()?.restaurer?.()
    return resultat?.achats ?? []
  } catch {
    return []
  }
}
