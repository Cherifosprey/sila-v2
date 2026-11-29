'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Plus } from 'lucide-react'
import { appel, dateHeure, lire } from '@/lib/portail-client'
import type { CodeRemis, Compte } from '@/lib/portail-types'
import { Bouton, Carte, Champ, CodeRemisDialog, Erreur, Pastille, Vide } from './ui'

const STATUT = {
  actif: { ton: 'ok', label: 'Actif' },
  invite: { ton: 'info', label: 'En attente d’activation' },
  suspendu: { ton: 'alerte', label: 'Suspendu' },
} as const

export function PartenairesVue() {
  const { data, error, mutate } = useSWR<{ comptes: Compte[] }>('/api/portail/partenaires', lire)
  const [ouvert, setOuvert] = useState(false)
  const [code, setCode] = useState<CodeRemis | null>(null)
  const [charge, setCharge] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  async function lancer(cle: string, fn: () => Promise<void>) {
    setCharge(cle)
    setErreur(null)
    try {
      await fn()
    } catch (e) {
      setErreur((e as Error).message)
    } finally {
      setCharge(null)
    }
  }

  const action = (c: Compte, a: string) =>
    lancer(`${c.id}-${a}`, async () => {
      const r = await appel<{ code: CodeRemis | null }>(`/api/portail/partenaires/${c.id}`, 'PATCH', { action: a })
      if (r.code) setCode(r.code)
      await mutate()
    })

  return (
    <div className="flex max-w-5xl flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-balance text-2xl font-bold text-foreground">Partenaires Total</h1>
        <p className="text-pretty leading-relaxed text-muted-foreground">
          Invitez les responsables Total. Ils créent ensuite leurs stations et leurs agents depuis l&apos;espace Total Admin.
        </p>
      </div>
      <Erreur message={erreur ?? error?.message ?? null} />
      {ouvert ? (
        <Carte>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              const f = Object.fromEntries(new FormData(e.currentTarget))
              lancer('creer', async () => {
                const r = await appel<{ code: CodeRemis }>('/api/portail/partenaires', 'POST', f)
                setOuvert(false)
                setCode(r.code)
                await mutate()
              })
            }}
          >
            <h2 className="font-semibold text-foreground">Inviter un Total Admin</h2>
            <div className="grid grid-cols-2 gap-3">
              <Champ label="Prénom" name="prenom" required />
              <Champ label="Nom" name="nom" required />
            </div>
            <Champ label="Téléphone" name="telephone" type="tel" inputMode="tel" placeholder="+224 6XX XX XX XX" required />
            <Champ label="E-mail professionnel" name="email" type="email" required />
            <div className="flex gap-2">
              <Bouton type="button" variante="secondaire" className="flex-1" onClick={() => setOuvert(false)}>
                Annuler
              </Bouton>
              <Bouton type="submit" className="flex-1" charge={charge === 'creer'}>
                Inviter
              </Bouton>
            </div>
          </form>
        </Carte>
      ) : (
        <Bouton onClick={() => setOuvert(true)} className="self-start">
          <Plus className="size-4" aria-hidden />
          Inviter un Total Admin
        </Bouton>
      )}
      {!data && !error && <Vide>Chargement…</Vide>}
      {data?.comptes.length === 0 && <Vide>Aucun Total Admin pour le moment.</Vide>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {data?.comptes.map((c) => (
          <Carte key={c.id} className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col">
                <span className="font-semibold text-foreground">{`${c.prenom} ${c.nom}`}</span>
                <span className="font-mono text-sm text-muted-foreground">{c.identifiant}</span>
              </div>
              <Pastille ton={STATUT[c.statut].ton}>{STATUT[c.statut].label}</Pastille>
            </div>
            <p className="truncate text-sm text-muted-foreground">{`${c.email} · ${c.telephone}`}</p>
            <p className="text-xs text-muted-foreground">Dernière connexion : {dateHeure(c.derniereConnexion)}</p>
            <div className="grid grid-cols-2 gap-2">
              <Bouton variante="secondaire" charge={charge === `${c.id}-nouveau-code`} onClick={() => action(c, 'nouveau-code')}>
                Nouveau code
              </Bouton>
              {c.statut === 'suspendu' ? (
                <Bouton variante="secondaire" charge={charge === `${c.id}-reactiver`} onClick={() => action(c, 'reactiver')}>
                  Réactiver
                </Bouton>
              ) : (
                <Bouton variante="danger" charge={charge === `${c.id}-suspendre`} onClick={() => action(c, 'suspendre')}>
                  Suspendre
                </Bouton>
              )}
            </div>
          </Carte>
        ))}
      </div>
      <CodeRemisDialog code={code} onClose={() => setCode(null)} />
    </div>
  )
}
