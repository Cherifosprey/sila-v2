/** Type partagé entre le serveur et l'interface. */
export type ModeDemo = {
  actif: boolean
  otp: 'test' | 'production'
  paiement: 'test' | 'production'
}

export const MODE_DEMO_LABEL = 'Données de démonstration'
