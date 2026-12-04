import 'server-only'
import { exigerAdmin } from './auth'
import { sessionCourante } from './portail/session'

/**
 * Administrateur autorisé sur le back-office : compte administrateur Sila
 * (session application) ou super administrateur du portail.
 */
export async function identiteAdministrateur(): Promise<string | null> {
  const compte = await exigerAdmin()
  if (compte) return compte.nom || 'Administrateur Sila'
  const portail = await sessionCourante()
  if (portail?.role === 'super_admin') return `${portail.prenom} ${portail.nom}`.trim() || 'Super Admin'
  return null
}
