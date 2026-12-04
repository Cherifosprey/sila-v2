'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Loader2, ShieldCheck, Trash2 } from 'lucide-react'
import { useSila } from '@/components/sila/sila-provider'

// Suppression définitive du compte SILA depuis les paramètres.
// Deux confirmations : code reçu par SMS sur le numéro du compte, puis saisie
// du mot « SUPPRIMER ». Aucune donnée locale n'est conservée après l'opération.

type Etape = 'ferme' | 'code' | 'final'

export function SuppressionCompte() {
  const { connecte, profil, resetOnboarding } = useSila()
  const router = useRouter()
  const [etape, setEtape] = useState<Etape>('ferme')
  const [code, setCode] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [codeSimule, setCodeSimule] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)

  if (!connecte) return null

  const fermer = () => {
    if (occupe) return
    setEtape('ferme')
    setCode('')
    setConfirmation('')
    setCodeSimule(null)
    setErreur(null)
  }

  const demanderCode = async () => {
    setErreur(null)
    setOccupe(true)
    try {
      const r = await fetch('/api/auth/compte/suppression', { method: 'POST' })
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

  const supprimer = async () => {
    setErreur(null)
    setOccupe(true)
    try {
      const r = await fetch('/api/auth/compte', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim(), confirmation: confirmation.trim() }),
      })
      const d = (await r.json().catch(() => ({}))) as { erreur?: string }
      if (!r.ok) {
        setErreur(d.erreur ?? 'Suppression impossible.')
        return
      }
      resetOnboarding()
      router.push('/')
    } catch {
      setErreur('Connexion impossible. Vérifiez votre réseau.')
    } finally {
      setOccupe(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        La suppression efface votre profil, vos véhicules, vos trajets synchronisés et vos notifications. Vos reçus de
        paiement sont conservés sans votre identité (obligation comptable).
      </p>

      {etape === 'ferme' && (
        <button
          type="button"
          onClick={() => setEtape('final')}
          className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-dense/10 text-sm font-semibold text-dense"
        >
          <Trash2 className="size-4" aria-hidden /> Supprimer mon compte
        </button>
      )}

      {etape === 'final' && (
        <div className="flex flex-col gap-3 rounded-2xl border border-dense/30 bg-dense/5 p-3">
          <p className="flex items-start gap-2 text-sm font-medium text-dense">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            Cette action est définitive. Un code de confirmation est envoyé par SMS au {profil.telephone || 'numéro du compte'}.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={fermer}
              disabled={occupe}
              className="min-h-11 flex-1 rounded-2xl bg-muted text-sm font-semibold disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={demanderCode}
              disabled={occupe}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-dense text-sm font-semibold text-white disabled:opacity-50"
            >
              {occupe && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Recevoir le code
            </button>
          </div>
        </div>
      )}

      {etape === 'code' && (
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-muted/40 p-3">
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
              className="min-h-11 rounded-xl border border-border bg-card px-3 text-base font-normal tracking-widest"
              placeholder="000000"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Saisissez SUPPRIMER
            <input
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value.toUpperCase())}
              autoComplete="off"
              className="min-h-11 rounded-xl border border-border bg-card px-3 text-base font-normal uppercase"
              placeholder="SUPPRIMER"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={fermer}
              disabled={occupe}
              className="min-h-11 flex-1 rounded-2xl bg-muted text-sm font-semibold disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={supprimer}
              disabled={occupe || code.length < 4 || confirmation.trim().toUpperCase() !== 'SUPPRIMER'}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-dense text-sm font-semibold text-white disabled:opacity-50"
            >
              {occupe && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Supprimer
            </button>
          </div>
        </div>
      )}

      {erreur && (
        <p role="alert" className="text-sm font-medium text-dense">
          {erreur}
        </p>
      )}

      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
        Vous pouvez aussi demander la suppression sans l&apos;application sur la page publique{' '}
        <a href="/legal/suppression-compte" className="font-semibold text-primary underline-offset-2 hover:underline">
          sila.gn/legal/suppression-compte
        </a>
        .
      </p>
    </div>
  )
}
