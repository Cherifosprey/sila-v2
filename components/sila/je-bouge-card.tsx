'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Lock, Play, ShieldCheck, Square } from 'lucide-react'
import { useSila } from '@/components/sila/sila-provider'
import { useCollecteStats } from '@/components/sila/collecte-runner'
import { journaliserConsentement } from '@/lib/sila-collecte'

export function JeBougeCard() {
  const { plan, jeBouge, setJeBouge } = useSila()
  const [confirming, setConfirming] = useState(false)
  const eligible = plan === 'ultime'
  const stats = useCollecteStats()

  let detail = 'Aidez à améliorer le Traffic en direct'
  if (jeBouge.active) {
    if (stats.statut === 'refusee') detail = 'Position refusée : autorisez-la dans les réglages du navigateur'
    else if (stats.statut === 'indisponible') detail = 'Position indisponible sur cet appareil'
    else if (stats.statut === 'attente-gps') detail = 'Recherche du signal GPS…'
    else detail = `Depuis ${jeBouge.since} · ${stats.points} points${stats.axe ? ` · axe ${stats.axe}` : ' · hors axe suivi'}`
  } else if (stats.dernierTrajetKm !== null) {
    detail = `Dernier trajet : ${stats.dernierTrajetKm.toLocaleString('fr-FR')} km enregistrés sur l'appareil`
  } else if (stats.trajetsEnAttente > 0) {
    detail = `${stats.trajetsEnAttente} trajet${stats.trajetsEnAttente > 1 ? 's' : ''} en attente d'envoi`
  }

  if (!eligible) {
    return (
      <Link href="/abonnements" className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <Lock className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">Je bouge</span>
          <span className="block text-sm text-muted-foreground">Disponible avec Sila Ultime</span>
        </span>
      </Link>
    )
  }

  return (
    <div className="rounded-3xl bg-deep p-3 text-deep-foreground">
      {!confirming ? (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (jeBouge.active) {
                journaliserConsentement(false)
                setJeBouge({ active: false })
              } else {
                setConfirming(true)
              }
            }}
            aria-pressed={jeBouge.active}
            className={`flex min-h-14 flex-1 items-center justify-center gap-2.5 rounded-2xl text-lg font-bold transition active:scale-[0.98] ${
              jeBouge.active ? 'bg-deep-foreground/10' : 'bg-primary shadow-lift'
            }`}
          >
            {jeBouge.active ? <Square className="size-5 fill-current" aria-hidden /> : <Play className="size-5 fill-current" aria-hidden />}
            {jeBouge.active ? 'Arrêter' : 'Je bouge'}
          </button>
          <div className="flex min-w-0 flex-1 flex-col pr-1" aria-live="polite">
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <span className={`size-2.5 rounded-full ${jeBouge.active ? 'bg-fluide' : 'bg-deep-foreground/40'}`} aria-hidden />
              {jeBouge.active ? 'Collecte active' : 'Collecte inactive'}
            </span>
            <span className="text-xs text-deep-foreground/70">{detail}</span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 p-1">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-fluide" aria-hidden />
            <p className="text-sm leading-relaxed text-deep-foreground/90">
              En activant « Je bouge », Sila utilise votre position pendant vos déplacements pour améliorer l&apos;état du
              trafic en temps réel. Les trajets restent enregistrés sur votre appareil, vous pouvez les exporter ou les
              supprimer dans Paramètres. Gardez l&apos;app ouverte et l&apos;écran allumé pendant la collecte.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirming(false)} className="min-h-12 flex-1 rounded-2xl bg-deep-foreground/10 font-semibold">
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                journaliserConsentement(true)
                setJeBouge({ active: true, since: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) })
                setConfirming(false)
              }}
              className="min-h-12 flex-1 rounded-2xl bg-primary font-semibold"
            >
              J&apos;accepte
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
