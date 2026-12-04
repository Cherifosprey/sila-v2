'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ShieldCheck } from 'lucide-react'
import { PrimaryButton, SilaLogo } from '@/components/sila/primitives'

export function ConnexionAdminForm() {
  const router = useRouter()
  const [telephone, setTelephone] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [code, setCode] = useState('')
  const [codeTest, setCodeTest] = useState('')
  const [otpRequis, setOtpRequis] = useState(false)
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setEnvoi(true)
    try {
      const r = await fetch('/api/admin/connexion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telephone, motDePasse, code: otpRequis ? code : undefined }),
      })
      const d = await r.json()
      if (!r.ok) {
        setErreur(d.erreur ?? 'Connexion impossible.')
        setEnvoi(false)
        return
      }
      if (d.otpRequis) {
        setOtpRequis(true)
        setCodeTest(d.codeTest ?? '')
        setCode('')
        setEnvoi(false)
        return
      }
      router.replace('/admin')
    } catch {
      setErreur('Connexion impossible. Vérifiez votre réseau.')
      setEnvoi(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-deep px-5 py-10 text-deep-foreground">
      <form onSubmit={soumettre} className="flex w-full max-w-sm flex-col gap-5 rounded-3xl bg-card p-6 text-foreground shadow-lift">
        <div className="flex flex-col items-center gap-3 text-center">
          <SilaLogo className="items-center" subtitle={false} />
          <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-primary">
            <ShieldCheck className="size-6" aria-hidden />
          </span>
          <h1 className="text-2xl font-extrabold">Espace administrateur</h1>
          <p className="text-sm text-muted-foreground">
            {otpRequis ? 'Saisissez le code de test à 6 chiffres.' : 'Numéro administrateur et mot de passe.'}
          </p>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Numéro de téléphone</span>
          <input
            autoFocus
            inputMode="tel"
            autoComplete="tel"
            value={telephone}
            onChange={(e) => setTelephone(e.target.value)}
            disabled={otpRequis}
            placeholder="+224 123 45 67 89"
            className="min-h-14 rounded-2xl bg-background px-4 text-base shadow-soft outline-none focus:ring-2 focus:ring-primary disabled:opacity-60"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Mot de passe</span>
          <input
            type="password"
            autoComplete="current-password"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            disabled={otpRequis}
            placeholder="••••••"
            className="min-h-14 rounded-2xl bg-background px-4 text-base shadow-soft outline-none focus:ring-2 focus:ring-primary disabled:opacity-60"
          />
        </label>

        {otpRequis && (
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Code de test</span>
            <input
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="000000"
              className="min-h-14 rounded-2xl bg-background px-4 text-base tracking-[0.3em] shadow-soft outline-none focus:ring-2 focus:ring-primary"
            />
          </label>
        )}

        {otpRequis && codeTest && (
          <p className="rounded-2xl bg-accent px-4 py-3 text-sm text-primary">
            Mode test : code généré par le serveur <strong className="tracking-wider">{codeTest}</strong>, valable
            10 minutes.
          </p>
        )}

        {erreur && (
          <p className="text-sm font-medium text-destructive" role="alert">
            {erreur}
          </p>
        )}

        <PrimaryButton
          type="submit"
          disabled={envoi || telephone.length < 8 || motDePasse.length < 4 || (otpRequis && code.length < 4)}
        >
          {envoi ? 'Connexion…' : otpRequis ? 'Valider le code' : 'Se connecter'}
        </PrimaryButton>

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          Accès réservé aux administrateurs. Chaque tentative est journalisée.
        </p>
      </form>
    </main>
  )
}
