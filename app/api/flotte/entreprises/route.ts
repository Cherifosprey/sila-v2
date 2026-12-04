import { avecFlotte } from '@/lib/server/flotte-api'
import { entreprisesTransportReferencees } from '@/lib/server/etablissements'
import type { EntrepriseReferencee } from '@/lib/flotte-types'

// Annuaire : les entreprises inscrites (validées + abonnement actif) peuvent
// recevoir une demande ; les entreprises simplement référencées n'exposent que
// des coordonnées professionnelles vérifiées.
export async function GET() {
  return avecFlotte(async ({ store }) => {
    const [entreprises, referencees] = await Promise.all([
      store.entreprisesPubliques(),
      entreprisesTransportReferencees().catch(() => []),
    ])
    const liste: EntrepriseReferencee[] = referencees.map((e) => ({
      id: e.id,
      nom: e.nom,
      ville: e.commune,
      quartier: e.quartier,
      adresse: e.adresse,
      telephone: e.telephone,
      whatsapp: e.whatsapp,
      description: e.description,
      source: e.source,
      sourceUrl: e.sourceUrl,
      verifieLe: e.verifieLe,
    }))
    return { entreprises, referencees: liste }
  })()
}
