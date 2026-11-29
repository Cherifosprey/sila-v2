'use client'

import useSWR from 'swr'
import type { InfoPublique, NouvelleInfo } from '@/lib/sila-infos'

const CLE = '/api/infos'

const lire = async (url: string) => {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw new Error('Chargement impossible')
  return ((await res.json()) as { infos: InfoPublique[] }).infos
}

async function envoyer<T>(url: string, corps?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: corps ? JSON.stringify(corps) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.erreur ?? 'Une erreur est survenue.')
  return data as T
}

export function useInfos() {
  const { data, error, isLoading, mutate } = useSWR(CLE, lire, { refreshInterval: 30_000, revalidateOnFocus: true })

  return {
    infos: data ?? [],
    isLoading,
    error,
    publier: async (entree: NouvelleInfo) => {
      await envoyer(CLE, entree)
      await mutate()
    },
    confirmer: async (id: string) => {
      await mutate(
        async (actuel) => {
          const { info } = await envoyer<{ info: InfoPublique }>(`${CLE}/${id}/confirmer`)
          return (actuel ?? []).map((i) => (i.id === id ? info : i))
        },
        {
          optimisticData: (actuel) =>
            (actuel ?? []).map((i) => (i.id === id ? { ...i, confirmeParMoi: true, confirmations: i.confirmations + 1 } : i)),
          rollbackOnError: true,
          revalidate: false,
        },
      )
    },
    signaler: async (id: string) => {
      await mutate(
        async (actuel) => {
          const { masquee } = await envoyer<{ masquee: boolean }>(`${CLE}/${id}/signaler`)
          return (actuel ?? []).flatMap((i) => (i.id !== id ? [i] : masquee ? [] : [{ ...i, signaleParMoi: true }]))
        },
        {
          optimisticData: (actuel) => (actuel ?? []).map((i) => (i.id === id ? { ...i, signaleParMoi: true } : i)),
          rollbackOnError: true,
          revalidate: false,
        },
      )
    },
  }
}
