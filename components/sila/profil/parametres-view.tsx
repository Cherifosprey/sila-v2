'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import { ChevronRight, Download, Monitor, Moon, Scale, Sun, Trash2 } from 'lucide-react'
import {
  exporterDonneesLocales,
  lireConsentements,
  lireMesures,
  lireTrajets,
  supprimerCollecte,
  supprimerToutesLesDonneesLocales,
  type Consentement,
} from '@/lib/sila-collecte'
import { PageHeader } from '@/components/sila/primitives'
import { useSila } from '@/components/sila/sila-provider'
import { SuppressionCompte } from './suppression-compte'
import { PAYS } from '@/lib/sila-data'
import { cn } from '@/lib/utils'

const THEMES = [
  { id: 'light', label: 'Clair', icon: Sun },
  { id: 'dark', label: 'Sombre', icon: Moon },
  { id: 'system', label: 'Système', icon: Monitor },
]

export function ParametresView() {
  const { theme: storedTheme, setTheme } = useTheme()
  const { connecte } = useSila()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const theme = mounted ? storedTheme : undefined
  const [pays, setPays] = useState('gn')
  const [alertes, setAlertes] = useState(true)
  const [localisation, setLocalisation] = useState(true)

  return (
    <main className="flex flex-col gap-5 pb-32">
      <PageHeader title="Paramètres" back="/profil" />

      <Group title="Apparence">
        <div className="flex gap-2 p-3" role="radiogroup" aria-label="Thème">
          {THEMES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={theme === id}
              onClick={() => setTheme(id)}
              className={cn('flex min-h-16 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-sm font-semibold transition', theme === id ? 'bg-primary text-primary-foreground' : 'bg-muted')}
            >
              <Icon className="size-5" aria-hidden /> {label}
            </button>
          ))}
        </div>
      </Group>

      <Group title="Pays">
        <ul className="divide-y divide-border">
          {PAYS.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                disabled={!p.disponible}
                onClick={() => setPays(p.id)}
                aria-pressed={pays === p.id}
                className="flex min-h-14 w-full items-center gap-3 px-4 text-left disabled:opacity-50"
              >
                <span className="flex-1">
                  <span className="block font-semibold">{p.name}</span>
                  <span className="block text-sm text-muted-foreground">{p.villes.join(', ')} · {p.indicatif} · {p.devise}</span>
                </span>
                {p.disponible ? (
                  <span className={cn('size-5 rounded-full border-2', pays === p.id ? 'border-primary bg-primary' : 'border-border')} aria-hidden />
                ) : (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">Bientôt</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </Group>

      <Group title="Préférences">
        <div className="divide-y divide-border">
          <Toggle label="Alertes trafic" desc="Sur vos axes fréquents" checked={alertes} onChange={setAlertes} />
          <Toggle label="Localisation" desc="Nécessaire pour le trafic et « Je bouge »" checked={localisation} onChange={setLocalisation} />
        </div>
      </Group>

      <DonneesLocales />

      {connecte && (
        <Group title="Compte">
          <SuppressionCompte />
        </Group>
      )}

      <Group title="Langue">
        <p className="px-4 py-4 font-semibold">Français <span className="text-sm font-normal text-muted-foreground">· autres langues bientôt</span></p>
      </Group>

      <Group title="À propos">
        <Link href="/legal" className="flex min-h-14 w-full items-center gap-3 px-4 text-left active:bg-muted">
          <Scale className="size-5 text-primary" aria-hidden />
          <span className="flex-1 font-semibold">Informations légales</span>
          <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
        </Link>
      </Group>
    </main>
  )
}

function DonneesLocales() {
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState<string | null>(null)
  const [trajets, setTrajets] = useState(0)
  const [mesures, setMesures] = useState(0)
  const [consentements, setConsentements] = useState<Consentement[]>([])

  useEffect(() => {
    setTrajets(lireTrajets().length)
    setMesures(lireMesures().length)
    setConsentements(lireConsentements().slice(0, 5))
  }, [version])

  const exporter = () => {
    const blob = new Blob([JSON.stringify(exporterDonneesLocales(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sila-mes-donnees-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMessage('Export téléchargé.')
  }

  const supprimerCollecteLocale = () => {
    supprimerCollecte()
    setMessage('Trajets et mesures supprimés de cet appareil.')
    setVersion((v) => v + 1)
  }

  const toutSupprimer = () => {
    if (!window.confirm('Supprimer toutes les données Sila de cet appareil (trajets, consentements, préférences) ?')) return
    supprimerToutesLesDonneesLocales()
    setMessage('Toutes les données locales ont été supprimées.')
    setVersion((v) => v + 1)
  }

  return (
    <Group title="Mes données">
      <div className="flex flex-col gap-3 p-4">
        <p className="text-sm leading-relaxed text-muted-foreground">
          {trajets} trajet{trajets > 1 ? 's' : ''} et {mesures} mesure{mesures > 1 ? 's' : ''} stockés sur cet appareil. Rien n&apos;est envoyé
          tant qu&apos;aucun compte n&apos;est connecté.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={exporter} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-muted text-sm font-semibold">
            <Download className="size-4" aria-hidden /> Exporter
          </button>
          <button type="button" onClick={supprimerCollecteLocale} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-muted text-sm font-semibold">
            <Trash2 className="size-4" aria-hidden /> Effacer les trajets
          </button>
        </div>
        <button type="button" onClick={toutSupprimer} className="min-h-12 rounded-2xl bg-dense/10 text-sm font-semibold text-dense">
          Tout supprimer sur cet appareil
        </button>
        {message && (
          <p role="status" className="text-sm font-medium text-fluide">
            {message}
          </p>
        )}
        {consentements.length > 0 && (
          <div className="border-t border-border pt-3">
            <h3 className="mb-1 text-sm font-semibold">Historique du consentement</h3>
            <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
              {consentements.map((c) => (
                <li key={c.id} className="flex justify-between gap-2">
                  <span>{c.accorde ? 'Collecte acceptée' : 'Collecte arrêtée'}</span>
                  <span className="tabular-nums">{new Date(c.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Group>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2 px-4">
      <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      <div className="overflow-hidden rounded-3xl bg-card shadow-soft">{children}</div>
    </section>
  )
}

function Toggle({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex min-h-16 w-full items-center gap-3 px-4 text-left">
      <span className="flex-1">
        <span className="block font-semibold">{label}</span>
        <span className="block text-sm text-muted-foreground">{desc}</span>
      </span>
      <span className={cn('flex h-7 w-12 items-center rounded-full p-0.5 transition', checked ? 'bg-primary' : 'bg-muted')} aria-hidden>
        <span className={cn('size-6 rounded-full bg-card shadow-soft transition', checked && 'translate-x-5')} />
      </span>
    </button>
  )
}
