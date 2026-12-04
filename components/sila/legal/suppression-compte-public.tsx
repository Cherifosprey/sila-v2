'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react'

// Formulaire public de suppression de compte (exigence Google Play).
// Fonctionne sans connexion : un code SMS envoyé au numéro du compte prouve
// l'identité, puis la saisie de « SUPPRIMER » confirme l'irréversibilité.

type Etape = 'numero' | 'code' | 'termine'

export function SuppressionComptePublic() {
  const [etape, setEtape] = useState<Etape>('numero')
  const [telephone, setTelephone] = useState('')
  const [code, setCode] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [codeSimule, setCodeSimule] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)

  const demanderCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur(null)
    setOccupe(true)
    try {
      const r = await fetch('/api/compte/suppression', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telephone }),
      })
      const d = (await r.json().catch(() => ({}))) as { erreur?: string; codeSimule?: string }
      if (!r.ok) {
        setErreur(d.erreur ?? 'Envoi du code impossible.')
        return
      }
      setCodeSimule(d.codeSimule ?? null)
      setEtape('code')
    } catch {
      setErreur('Connexion impossible. Vérifiez votre réseau.')
    } finally {
      setOccupe(false)
    }
  }

  const supprimer = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur(null)
    setOccupe(true)
    try {
      const r = await fetch('/api/compte/suppression', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telephone, code: code.trim(), confirmation: confirmation.trim() }),
      })
      const d = (await r.json().catch(() => ({}))) as { erreur?: string }
      if (!r.ok) {
        setErreur(d.erreur ?? 'Suppression impossible.')
        return
      }
      setEtape('termine')
    } catch {
      setErreur('Connexion impossible. Vérifiez votre réseau.')
    } finally {
      setOccupe(false)
    }
  }

  if (etape === 'termine') {
    return (
      <div className="mx-4 flex flex-col items-center gap-3 rounded-3xl bg-card p-6 text-center shadow-soft">
        <CheckCircle2 className="size-10 text-fluide" aria-hidden />
        <h2 className="text-lg font-bold">Compte supprimé</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Votre compte SILA et vos données personnelles ont été supprimés. Les reçus de paiement sont conservés sans votre
          identité pour répondre à nos obligations comptables.
        </p>
        <Link href="/" className="mt-2 min-h-11 rounded-2xl bg-primary px-5 text-sm font-semibold leading-[2.75rem] text-primary-foreground">
          Revenir à SILA
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={etape === 'numero' ? demanderCode : supprimer} className="mx-4 flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft">
      <p className="flex items-start gap-2 rounded-2xl bg-dense/5 p-3 text-sm font-medium text-dense">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
        La suppression est définitive : profil, véhicules, trajets synchronisés, notifications et accès au compte.
      </p>

      <label className="flex flex-col gap-1 text-sm font-semibold">
        Numéro de téléphone du compte
        <input
          value={telephone}
          onChange={(e) => setTelephone(e.target.value)}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          disabled={etape === 'code'}
          placeholder="+224 620 00 00 01"
          className="min-h-12 rounded-2xl border border-border bg-background px-3 text-base font-normal disabled:opacity-60"
        />
      </label>

      {etape === 'code' && (
        <>
          {codeSimule && (
            <p className="rounded-xl bg-primary/10 px-3 py-2 text-sm font-semibold text-primary">
              Mode test : code {codeSimule}
            </p>
          )}
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Code reçu par SMS
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              placeholder="000000"
              className="min-h-12 rounded-2xl border border-border bg-background px-3 text-base font-normal tracking-widest"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Saisissez SUPPRIMER pour confirmer
            <input
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value.toUpperCase())}
              required
              autoComplete="off"
              placeholder="SUPPRIMER"
              className="min-h-12 rounded-2xl border border-border bg-background px-3 text-base font-normal uppercase"
            />
          </label>
        </>
      )}

      {erreur && (
        <p role="alert" className="text-sm font-medium text-dense">
          {erreur}
        </p>
      )}

      <button
        type="submit"
        disabled={occupe || (etape === 'code' && (code.length < 4 || confirmation.trim().toUpperCase() !== 'SUPPRIMER'))}
        className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-dense text-sm font-semibold text-white disabled:opacity-50"
      >
        {occupe && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {etape === 'numero' ? 'Recevoir le code de confirmation' : 'Supprimer définitivement mon compte'}
      </button>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Vous pouvez aussi supprimer votre compte depuis l&apos;application : Profil → Paramètres → Compte.
      </p>
    </form>
  )
}
