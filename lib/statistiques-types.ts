export type PointSerie = { x: string; km: number; minutes: number }
export type TrajetRecent = { id: string; debut: string; km: number; minutes: number }

export type Statistiques = {
  semaine: PointSerie[]
  annee: PointSerie[]
  recents: TrajetRecent[]
  total: { km: number; minutes: number; trajets: number }
}
