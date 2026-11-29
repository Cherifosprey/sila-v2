// Formatting helpers for the admin space. Dates are rendered in UTC so the
// server and the browser always produce the same text.

const nombre = new Intl.NumberFormat('fr-FR')

export function formatNombre(n: number) {
  return nombre.format(Math.round(n))
}

export function formatGnf(n: number) {
  return `${nombre.format(Math.round(n))} GNF`
}

export function formatCompact(n: number) {
  if (Math.abs(n) >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1).replace('.', ',')} Md`
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',')} M`
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1).replace('.', ',')} k`
  return String(Math.round(n))
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso))
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(new Date(iso))
}

export const ADMIN_NOW = new Date('2026-11-28T09:30:00Z').getTime()

export function formatRelative(iso: string) {
  const min = Math.max(0, Math.round((ADMIN_NOW - new Date(iso).getTime()) / 60_000))
  if (min < 1) return "à l'instant"
  if (min < 60) return `il y a ${min} min`
  if (min < 60 * 24) return `il y a ${Math.round(min / 60)} h`
  return `il y a ${Math.round(min / 60 / 24)} j`
}

export function toCsv<T extends Record<string, string | number | boolean>>(rows: T[]) {
  if (rows.length === 0) return ''
  const cols = Object.keys(rows[0])
  const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`
  return [cols.map(esc).join(';'), ...rows.map((r) => cols.map((c) => esc(r[c])).join(';'))].join('\n')
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
