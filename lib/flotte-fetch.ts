export async function fetcher<T = unknown>(url: string): Promise<T> {
  const r = await fetch(url, { credentials: 'same-origin' })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.erreur ?? 'Impossible de charger les données.')
  return j as T
}

export async function appel<T = unknown>(url: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown): Promise<T> {
  const r = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.erreur ?? 'Une erreur est survenue, réessayez.')
  return j as T
}
