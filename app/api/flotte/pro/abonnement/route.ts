import { avecFlotte } from '@/lib/server/flotte-api'
import { ErreurFlotte } from '@/lib/server/flotte-regles'

// Activation d'essai. En production, l'activation payante doit être faite par le webhook
// du prestataire de paiement (appeler store.activerAbonnement après vérification de la signature).
export async function POST() {
  return avecFlotte(async ({ uid, store }) => {
    const jours = store.mode === 'memoire' ? 30 : Number(process.env.FLOTTE_ESSAI_JOURS ?? 0)
    if (!jours) throw new ErreurFlotte('Le paiement en ligne de Flotte Pro n’est pas encore activé.', 402)
    const { abonnement } = await store.espacePro(uid)
    if (abonnement && store.mode !== 'memoire') throw new ErreurFlotte('La période d’essai a déjà été utilisée.', 409)
    await store.activerAbonnement(uid, jours, 'essai')
  })()
}
