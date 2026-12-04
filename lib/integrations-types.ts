// Types partagés entre le serveur et le back-office pour les intégrations API.
// Aucune valeur secrète : uniquement des états et des libellés.

export type Prestataire = 'sakitoo' | 'chapchap'
export type ModeIntegration = 'test' | 'production'

export type LigneJournal = {
  id: string
  type: string
  niveau: 'info' | 'succes' | 'erreur'
  message: string
  creeLe: string
}

export type Statistique = { label: string; valeur: string }
export type Statistiques = Statistique[]

export type EtatPrestataire = {
  id: Prestataire
  nom: string
  description: string
  documentation: string
  mode: ModeIntegration
  modeEnv: ModeIntegration
  cles: { test: boolean; production: boolean }
  cleActive: boolean
  /** true quand une seule clé sert les deux modes (Chap Chap Pay). */
  cleUnique: boolean
  dernierTest: { ok: boolean; message: string; mode: ModeIntegration | null; date: string } | null
  journal: LigneJournal[]
  statistiques: Statistiques
  parametres: { label: string; valeur: string }[]
}

export type EtatIntegrations = {
  prestataires: EtatPrestataire[]
  webhookChapchap: string
  urlApplication: string
}
