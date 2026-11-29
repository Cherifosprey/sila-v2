export async function appel<T = unknown>(url: string, methode = 'GET', corps?: unknown): Promise<T> {
  const r = await fetch(url, {
    method: methode,
    credentials: 'same-origin',
    headers: corps === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: corps === undefined ? undefined : JSON.stringify(corps),
  })
  const d = await r.json().catch(() => ({}))
  if (r.status === 401 && typeof window !== 'undefined' && !url.includes('/connexion') && !url.includes('/activation')) {
    window.location.reload()
  }
  if (!r.ok) throw new Error((d as { erreur?: string }).erreur ?? 'Une erreur est survenue. Réessayez.')
  return d as T
}

export const lire = <T,>(url: string) => appel<T>(url)

export function dateHeure(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function gnf(n: number) {
  return `${new Intl.NumberFormat('fr-FR').format(n)} GNF`
}
