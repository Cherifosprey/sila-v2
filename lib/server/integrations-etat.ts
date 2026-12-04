import 'server-only'
import { OFFRE_LABEL, OFFRE_PRIX_GNF } from '@/lib/admin-data'
import type { EtatIntegrations, EtatPrestataire, ModeIntegration } from '@/lib/integrations-types'
import { baseSakitoo, clesSakitoo } from './sakitoo'
import { chapchapConfigure } from './chapchap'
import { dernierTest, journalRecent, modeDepuisEnv, modeIntegration, statistiques } from './integrations'

// État lisible des intégrations pour le back-office. Aucune clé n'est exposée :
// seulement leur présence, le mode, les tests et les statistiques.

function urlApplication() {
  return (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '')
}

export async function etatIntegrations(): Promise<EtatIntegrations> {
  const [modeSakitoo, modeChapchap] = await Promise.all([modeIntegration('sakitoo'), modeIntegration('chapchap')])
  const [testSakitoo, testChapchap, journalSakitoo, journalChapchap, statsSakitoo, statsChapchap] = await Promise.all([
    dernierTest('sakitoo'),
    dernierTest('chapchap'),
    journalRecent('sakitoo'),
    journalRecent('chapchap'),
    statistiques('sakitoo'),
    statistiques('chapchap'),
  ])

  const clesSms = clesSakitoo()
  const app = urlApplication()

  const sakitoo: EtatPrestataire = {
    id: 'sakitoo',
    nom: 'Sakitoo SMS',
    description: 'Codes OTP à 6 chiffres pour l’inscription, la connexion et la récupération de compte.',
    documentation: 'https://www.sakitoosms.com/developpeurs',
    mode: modeSakitoo,
    modeEnv: modeDepuisEnv('sakitoo'),
    cles: clesSms,
    cleActive: modeSakitoo === 'production' ? clesSms.production : clesSms.test,
    cleUnique: false,
    dernierTest: testSakitoo,
    journal: journalSakitoo,
    statistiques: statsSakitoo,
    parametres: [
      { label: 'URL de base', valeur: baseSakitoo() },
      { label: 'Code de test', valeur: '000000 (aucun SMS, aucun débit)' },
      { label: 'Numéros de test', valeur: 'tout numéro au format valide (règles du bac à sable Sakitoo)' },
      { label: 'Durée d’un code', valeur: '5 minutes · 5 essais' },
      { label: 'Clé utilisée', valeur: modeSakitoo === 'production' ? 'SAKITOO_LIVE_API_KEY' : 'SAKITOO_TEST_API_KEY' },
    ],
  }

  const chapchap: EtatPrestataire = {
    id: 'chapchap',
    nom: 'Chap Chap Pay',
    description: 'Paiement des abonnements Ultime et Flotte Pro par mobile money, carte et PayCard.',
    documentation: 'https://chapchappay.com/guide/',
    mode: modeChapchap,
    modeEnv: modeDepuisEnv('chapchap'),
    cles: { test: chapchapConfigure(), production: chapchapConfigure() },
    cleActive: chapchapConfigure(),
    cleUnique: true,
    dernierTest: testChapchap,
    journal: journalChapchap,
    statistiques: statsChapchap,
    parametres: [
      { label: 'URL de base', valeur: (process.env.CHAPCHAP_BASE_URL || 'https://chapchappay.com/api').replace(/\/+$/, '') },
      { label: 'URL du webhook', valeur: `${app}/api/paiements/webhook` },
      { label: 'Signature', valeur: 'CCP-HMAC-Signature · HMAC-SHA256 du corps brut' },
      { label: 'Offres payantes', valeur: (['ultime', 'pro'] as const).map((o) => `${OFFRE_LABEL[o]} ${OFFRE_PRIX_GNF[o].toLocaleString('fr-FR')} GNF`).join(' · ') },
      { label: 'Confirmation', valeur: 'Webhook signé + vérification serveur du montant' },
    ],
  }

  return { prestataires: [sakitoo, chapchap], webhookChapchap: `${app}/api/paiements/webhook`, urlApplication: app }
}
