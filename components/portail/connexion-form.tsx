'use client'

import { useState } from 'react'
import { appel } from '@/lib/portail-client'
import { ACCUEIL_PAR_ROLE, ROLE_PAR_ESPACE, type Espace } from '@/lib/portail-types'
import { Bouton, Champ, Erreur, Onglets } from './ui'

function destinationSure(espace: Espace, suite: string | undefined, defaut: string) {
  const racine = ACCUEIL_PAR_ROLE[ROLE_PAR_ESPACE[espace]]
  if (!suite || !suite.startsWith('/') || suite.startsWith('//')) return defaut
  return suite === racine || suite.startsWith(`${racine}/`) || suite.startsWith(`${racine}?`) ? suite : defaut
}

export function ConnexionForm({ espace, suite }: { espace: Espace; suite?: string }) {
  const [mode, setMode] = useState<'connexion' | 'activation'>('connexion')
  const [charge, setCharge] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget))
    if (mode === 'activation' && f.motDePasse !== f.confirmation) {
      setErreur('Les deux mots de passe ne correspondent pas.')
      return
    }
    setCharge(true)
    setErreur(null)
    try {
      const url = mode === 'connexion' ? '/api/portail/connexion' : '/api/portail/activation'
      const { redirection } = await appel<{ redirection: string }>(url, 'POST', { ...f, espace })
      window.location.href = destinationSure(espace, suite, redirection)
    } catch (err) {
      setErreur((err as Error).message)
      setCharge(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {espace !== 'sila' && (
        <Onglets
          valeur={mode}
          onChange={(m) => {
            setMode(m)
            setErreur(null)
          }}
          options={[
            { id: 'connexion', label: 'Se connecter' },
            { id: 'activation', label: 'J’ai reçu un code' },
          ]}
        />
      )}
      <form key={mode} onSubmit={envoyer} className="flex flex-col gap-4">
        <Champ
          label="Identifiant"
          name="identifiant"
          autoComplete="username"
          autoCapitalize="characters"
          placeholder={espace === 'agent' ? 'AGT-…' : espace === 'total' ? 'TOT-…' : 'admin'}
          required
        />
        {mode === 'activation' && (
          <Champ label="Code reçu" name="code" autoComplete="one-time-code" autoCapitalize="characters" placeholder="XXXX-XXXX" required aide="Ce code vous a été remis par votre administrateur." />
        )}
        <Champ
          label={mode === 'activation' ? 'Choisissez un mot de passe' : 'Mot de passe'}
          name="motDePasse"
          type="password"
          autoComplete={mode === 'activation' ? 'new-password' : 'current-password'}
          minLength={mode === 'activation' ? 10 : undefined}
          aide={mode === 'activation' ? '10 caractères minimum, avec une lettre et un chiffre.' : undefined}
          required
        />
        {mode === 'activation' && <Champ label="Confirmez le mot de passe" name="confirmation" type="password" autoComplete="new-password" required />}
        <Erreur message={erreur} />
        <Bouton type="submit" charge={charge} className="h-12 text-base">
          {mode === 'connexion' ? 'Se connecter' : 'Activer mon compte'}
        </Bouton>
      </form>
      {espace !== 'sila' && mode === 'connexion' && (
        <p className="text-sm leading-relaxed text-muted-foreground">
          Mot de passe oublié ? Demandez un code de récupération à votre administrateur, puis utilisez l&apos;onglet « J&apos;ai reçu un code ».
        </p>
      )}
    </div>
  )
}
