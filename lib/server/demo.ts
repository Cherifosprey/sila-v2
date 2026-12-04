import 'server-only'
import type { ModeDemo } from '@/lib/mode-demo'

export type { ModeDemo }

/**
 * Mode démonstration — décision unique, côté serveur.
 *
 * Tant que les deux intégrations (OTP Sakitoo et paiement Chap Chap Pay) ne
 * sont pas en production, les présentations commerciales gardent des données
 * fictives clairement identifiées. Dès que les deux sont en production, ces
 * données disparaissent des espaces opérationnels ; les données réellement
 * enregistrées restent intactes.
 */
export function modeDemo(): ModeDemo {
  const otp = process.env.SAKITOO_MODE === 'production' ? 'production' : 'test'
  const paiement = process.env.CHAPCHAP_MODE === 'production' ? 'production' : 'test'
  return { actif: otp !== 'production' || paiement !== 'production', otp, paiement }
}
