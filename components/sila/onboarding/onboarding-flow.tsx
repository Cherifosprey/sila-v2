'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Bike, Car, Check, Crown, Fuel, MapPin, Navigation, Route, ShieldCheck, Truck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { OffreChooser } from '@/components/sila/abonnement/offre-chooser'
import { marquesPour } from '@/lib/sila-marques'
import { PAYS, type PlanId, type Vehicule } from '@/lib/sila-data'
import { PrimaryButton, SilaLogo } from '@/components/sila/primitives'
import { useSila, type Profil } from '@/components/sila/sila-provider'
import { SplashScreen } from '@/components/sila/onboarding/splash-screen'

const SLIDES = [
  {
    image: '/images/conakry-hero.webp',
    icon: Navigation,
    title: 'Le trafic de votre ville, en temps réel',
    text: 'Voyez où ça bloque avant de partir et gagnez du temps chaque jour.',
  },
  {
    image: '/images/flotte.webp',
    icon: Route,
    title: 'Tous les axes de circulation',
    text: 'Fluide, ralenti ou embouteillé : l’état de chaque axe, mis à jour en continu.',
  },
  {
    image: '/images/total-station.jpg',
    icon: Fuel,
    title: 'Les services autour de vous',
    text: 'Stations TotalEnergies, hôtels, pharmacies et tourisme, à portée de main.',
  },
]

const SPLASH_MS = 2200

const STEPS = ['pays', 'telephone', 'code', 'motdepasse', 'profil', 'vehicule', 'localisation', 'abonnement'] as const
const STEPS_CONNEXION = ['telephone', 'code', 'motdepasse'] as const
type Step = 'splash' | 'intro' | (typeof STEPS)[number]
type Mode = 'inscription' | 'connexion'

const CATEGORIES = [
  { id: 'Automobile', icon: Car },
  { id: 'Moto', icon: Bike },
  { id: 'Camion', icon: Truck },
]

export function OnboardingFlow() {
  const router = useRouter()
  const { completeOnboarding, demanderCode, seConnecter } = useSila()
  const [step, setStep] = useState<Step>('splash')
  const [mode, setMode] = useState<Mode>('inscription')
  const [erreur, setErreur] = useState('')
  const [slide, setSlide] = useState(0)

  const [paysId, setPaysId] = useState('gn')
  const pays = PAYS.find((p) => p.id === paysId) ?? PAYS[0]
  const [telephone, setTelephone] = useState('')
  const [code, setCode] = useState('')
  const [codeSimule, setCodeSimule] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [prenom, setPrenom] = useState('')
  const [nom, setNom] = useState('')
  const [categorie, setCategorie] = useState('Automobile')
  const [marque, setMarque] = useState('')
  const [modele, setModele] = useState('')
  const [annee, setAnnee] = useState('')
  const [plan, setPlan] = useState<PlanId>('standard')

  useEffect(() => {
    if (step !== 'splash') return
    const t = setTimeout(() => setStep('intro'), SPLASH_MS)
    return () => clearTimeout(t)
  }, [step])

  const steps: readonly Step[] = mode === 'connexion' ? STEPS_CONNEXION : STEPS
  const stepIndex = steps.indexOf(step)
  const go = (s: Step) => {
    setErreur('')
    setStep(s)
  }
  const back = () => {
    if (stepIndex <= 0) go('intro')
    else go(steps[stepIndex - 1])
  }
  const demarrer = (m: Mode) => {
    setMode(m)
    setCode('')
    setMotDePasse('')
    setConfirmation('')
    go(m === 'connexion' ? 'telephone' : 'pays')
  }

  const envoyerCode = async () => {
    setErreur('')
    setEnvoi(true)
    const r = await demanderCode(telephone, mode)
    setEnvoi(false)
    if (!r.ok) {
      setErreur(r.erreur ?? 'Envoi du code impossible.')
      return
    }
    setCodeSimule(r.codeSimule ?? '')
    setCode('')
    go('code')
  }

  const verifierCode = async () => {
    setErreur('')
    setEnvoi(true)
    const r = await seConnecter(telephone, code, mode)
    setEnvoi(false)
    if (!r.ok) {
      setErreur(r.erreur ?? 'Code incorrect. Réessayez.')
      return
    }
    if (r.motDePasseRequis) {
      setMotDePasse('')
      setConfirmation('')
      go('motdepasse')
      return
    }
    if (mode === 'connexion' || r.demo) {
      router.replace('/')
      return
    }
    go('profil')
  }

  const validerMotDePasse = async () => {
    setErreur('')
    if (motDePasse.length < 6) {
      setErreur('Le mot de passe doit contenir au moins 6 caractères.')
      return
    }
    if (mode === 'inscription' && motDePasse !== confirmation) {
      setErreur('Les deux mots de passe ne correspondent pas.')
      return
    }
    setEnvoi(true)
    const r = await seConnecter(telephone, code, mode, motDePasse)
    setEnvoi(false)
    if (!r.ok) {
      setErreur(r.erreur ?? 'Connexion impossible. Réessayez.')
      return
    }
    if (mode === 'connexion' || r.demo) {
      router.replace('/')
      return
    }
    go('profil')
  }

  const finish = async (entreprise?: string) => {
    const vehicules: Vehicule[] =
      marque && modele
        ? [{ id: `v-${Date.now()}`, categorie, marque, modele, annee: Number(annee) || new Date().getFullYear(), usage: 'Personnelle', image: categorie === 'Automobile' ? '/images/vehicule-corolla.webp' : undefined }]
        : []
    const profil: Profil = { prenom: prenom.trim(), nom: nom.trim(), telephone, pays: pays.name, ville: pays.villes[0] }
    const ok = await completeOnboarding({ profil, plan, vehicules, entreprise: entreprise?.trim() || null })
    if (!ok) {
      setErreur('Enregistrement impossible. Réessayez.')
      return
    }
    // Offre payante ou flotte : le règlement se fait sur la page Abonnements.
    router.replace(entreprise || plan !== 'standard' ? '/abonnements' : '/')
  }

  if (step === 'splash') {
    return <SplashScreen duration={SPLASH_MS} />
  }

  if (step === 'intro') {
    const s = SLIDES[slide]
    const Icon = s.icon
    const last = slide === SLIDES.length - 1
    return (
      <main className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col bg-deep text-deep-foreground">
        <div className="relative flex-1 overflow-hidden">
          {SLIDES.map((sl, i) => (
            <Image
              key={sl.image}
              src={sl.image}
              alt=""
              fill
              priority={i === 0}
              sizes="448px"
              className={cn('object-cover transition-opacity duration-500', i === slide ? 'opacity-100' : 'opacity-0')}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-b from-deep/40 via-transparent to-deep" />
          <div className="pt-safe absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-4">
            <SilaLogo subtitle={false} />
            {!last && (
              <button type="button" onClick={() => setSlide(SLIDES.length - 1)} className="glass-dark min-h-11 rounded-full px-4 text-sm font-semibold">
                Passer
              </button>
            )}
          </div>
        </div>

        <div key={slide} className="rise flex flex-col gap-5 px-6 pb-10 pt-2">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-primary">
            <Icon className="size-6" aria-hidden />
          </span>
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-extrabold leading-tight text-balance">{s.title}</h1>
            <p className="text-base leading-relaxed text-deep-foreground/80 text-pretty">{s.text}</p>
          </div>
          <div className="flex items-center gap-2" aria-label={`Étape ${slide + 1} sur ${SLIDES.length}`}>
            {SLIDES.map((_, i) => (
              <span key={i} className={cn('h-1.5 rounded-full transition-all', i === slide ? 'w-8 bg-primary' : 'w-1.5 bg-deep-foreground/30')} />
            ))}
          </div>
          {last ? (
            <div className="flex flex-col gap-3">
              <PrimaryButton type="button" onClick={() => demarrer('inscription')}>
                Créer un compte
              </PrimaryButton>
              <button
                type="button"
                onClick={() => demarrer('connexion')}
                className="glass-dark min-h-14 w-full rounded-2xl text-base font-bold transition active:scale-[0.98]"
              >
                Se connecter à mon compte
              </button>
            </div>
          ) : (
            <PrimaryButton type="button" onClick={() => setSlide(slide + 1)}>
              Suivant
            </PrimaryButton>
          )}
        </div>
      </main>
    )
  }

  const phoneDigits = telephone.replace(/\D/g, '')

  return (
    <main className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col bg-background">
      <header className="pt-safe flex flex-col gap-4 px-5 pt-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={back} aria-label="Retour" className="flex size-11 items-center justify-center rounded-full bg-destructive text-primary-foreground shadow-soft transition active:scale-95 active:brightness-90">
            <ArrowLeft className="size-6" strokeWidth={2.5} />
          </button>
          <div
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={steps.length}
            aria-valuenow={stepIndex + 1}
            aria-label={mode === 'connexion' ? 'Progression de la connexion' : 'Progression de l’inscription'}
          >
            <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }} />
          </div>
          <span className="w-10 text-right text-sm font-semibold text-muted-foreground">
            {stepIndex + 1}/{steps.length}
          </span>
        </div>
      </header>

      <div key={step} className="rise flex flex-1 flex-col gap-6 overflow-y-auto px-5 pb-6 pt-6">
        {step === 'pays' && (
          <>
            <StepTitle title="Où roulez-vous ?" text="Choisissez votre pays. Sila s’adapte à votre ville et à votre devise." />
            <ul className="flex flex-col gap-3">
              {PAYS.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    disabled={!p.disponible}
                    onClick={() => setPaysId(p.id)}
                    aria-pressed={paysId === p.id}
                    className={cn(
                      'flex min-h-16 w-full items-center gap-4 rounded-2xl border-2 bg-card px-4 text-left transition active:scale-[0.99] disabled:opacity-50',
                      paysId === p.id ? 'border-primary' : 'border-transparent shadow-soft',
                    )}
                  >
                    <MapPin className={cn('size-5 shrink-0', paysId === p.id ? 'text-primary' : 'text-muted-foreground')} aria-hidden />
                    <span className="flex-1">
                      <span className="block font-semibold">{p.name}</span>
                      <span className="block text-sm text-muted-foreground">
                        {p.villes.join(', ')} · {p.indicatif}
                      </span>
                    </span>
                    {p.disponible ? (
                      paysId === p.id && <Check className="size-5 text-primary" aria-hidden />
                    ) : (
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">Bientôt</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {step === 'telephone' && (
          <>
            <StepTitle
              title={mode === 'connexion' ? 'Connexion à votre compte' : 'Votre numéro de téléphone'}
              text={
                mode === 'connexion'
                  ? 'Entrez le numéro utilisé lors de votre inscription. Nous vous enverrons un code par SMS.'
                  : 'Nous vous enverrons un code par SMS pour vérifier votre compte.'
              }
            />
            <label className="flex min-h-15 items-center gap-3 rounded-2xl bg-card px-4 shadow-soft focus-within:ring-2 focus-within:ring-primary">
              <span className="border-r border-border pr-3 font-semibold">{pays.indicatif}</span>
              <span className="sr-only">Numéro de téléphone</span>
              <input
                autoFocus
                inputMode="tel"
                autoComplete="tel-national"
                value={telephone}
                onChange={(e) => {
                  setErreur('')
                  setTelephone(e.target.value.replace(/[^\d ]/g, '').slice(0, 12))
                }}
                placeholder="6XX XX XX XX"
                className="min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground"
              />
            </label>
            {erreur && (
              <div className="flex flex-col gap-2 rounded-2xl bg-destructive/10 p-4" role="alert">
                <p className="text-sm font-medium text-destructive">{erreur}</p>
                <button
                  type="button"
                  onClick={() => demarrer(mode === 'inscription' ? 'connexion' : 'inscription')}
                  className="min-h-11 self-start text-sm font-semibold text-primary"
                >
                  {mode === 'inscription' ? 'Se connecter' : 'Créer un compte'}
                </button>
              </div>
            )}
            {mode === 'inscription' && (
              <p className="text-sm text-muted-foreground">En continuant, vous acceptez les conditions d’utilisation de Sila.</p>
            )}
          </>
        )}

        {step === 'code' && (
          <>
            <StepTitle title="Entrez le code reçu" text={`Code envoyé au ${pays.indicatif} ${telephone}.`} />
            <p className="rounded-2xl bg-accent px-4 py-3 text-sm text-accent-foreground">
              Envoi SMS simulé : votre code est <strong className="font-bold tracking-wider">{codeSimule || '—'}</strong>.
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Accès de démonstration : code <strong className="font-semibold">123456</strong> (compte de test) ou{' '}
              <strong className="font-semibold">9999</strong> (administrateur), sans mot de passe.
            </p>
            <OtpInput
              value={code}
              onChange={(v) => {
                setErreur('')
                setCode(v)
              }}
            />
            {erreur && (
              <p className="text-sm font-medium text-destructive" role="alert">
                {erreur}
              </p>
            )}
            <button type="button" onClick={envoyerCode} className="min-h-11 self-start text-sm font-semibold text-primary">
              Renvoyer le code
            </button>
          </>
        )}

        {step === 'motdepasse' && (
          <>
            <StepTitle
              title={mode === 'inscription' ? 'Choisissez un mot de passe' : 'Votre mot de passe'}
              text="Ce mot de passe protège votre compte en plus du code SMS. Ne le communiquez à personne."
            />
            <div className="flex flex-col gap-3">
              <TextField
                label="Mot de passe"
                value={motDePasse}
                onChange={(v) => {
                  setErreur('')
                  setMotDePasse(v)
                }}
                type="password"
                autoComplete={mode === 'inscription' ? 'new-password' : 'current-password'}
                autoFocus
                placeholder="6 caractères minimum"
              />
              {mode === 'inscription' && (
                <TextField
                  label="Confirmer le mot de passe"
                  value={confirmation}
                  onChange={(v) => {
                    setErreur('')
                    setConfirmation(v)
                  }}
                  type="password"
                  autoComplete="new-password"
                />
              )}
            </div>
            {erreur && (
              <p className="text-sm font-medium text-destructive" role="alert">
                {erreur}
              </p>
            )}
          </>
        )}

        {step === 'profil' && (
          <>
            <StepTitle title="Comment vous appelez-vous ?" text="Votre prénom apparaîtra sur votre tableau de bord." />
            <div className="flex flex-col gap-3">
              <TextField label="Prénom" value={prenom} onChange={setPrenom} autoComplete="given-name" autoFocus />
              <TextField label="Nom" value={nom} onChange={setNom} autoComplete="family-name" />
            </div>
          </>
        )}

        {step === 'vehicule' && (
          <>
            <StepTitle title="Votre véhicule" text="Ajoutez votre véhicule principal. Vous pourrez en ajouter d’autres plus tard." />
            <div className="grid grid-cols-3 gap-3">
              {CATEGORIES.map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setCategorie(id)
                    setMarque('')
                    setModele('')
                  }}
                  aria-pressed={categorie === id}
                  className={cn(
                    'flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 bg-card text-sm font-semibold transition active:scale-95',
                    categorie === id ? 'border-primary text-primary' : 'border-transparent shadow-soft',
                  )}
                >
                  <Icon className="size-6" aria-hidden />
                  {id}
                </button>
              ))}
            </div>
            <SelectField
              label="Marque"
              value={marque}
              onChange={(v) => {
                setMarque(v)
                setModele('')
              }}
              options={Object.keys(marquesPour(categorie))}
            />
            <SelectField label="Modèle" value={modele} onChange={setModele} options={marque ? marquesPour(categorie)[marque] ?? [] : []} disabled={!marque} />
            <TextField label="Année" value={annee} onChange={(v) => setAnnee(v.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder="2018" />
          </>
        )}

        {step === 'localisation' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
            <span className="flex size-24 items-center justify-center rounded-full bg-accent text-primary">
              <MapPin className="size-11" aria-hidden />
            </span>
            <StepTitle
              title="Activez la localisation"
              text="Sila utilise votre position pour afficher le trafic et les services autour de vous. Vous gardez le contrôle dans les paramètres."
              center
            />
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="size-4 text-fluide" aria-hidden /> Vos données restent privées
            </p>
          </div>
        )}

        {step === 'abonnement' && (
          <>
            <StepTitle title="Choisissez votre offre" text="Commencez gratuitement. Vous pouvez changer d’offre à tout moment." />
            <OffreChooser
              plan={plan}
              onSelectPlan={setPlan}
              entreprise={null}
              onActiverPro={(nom) => finish(nom)}
              proLabel="Activer Flotte Pro et continuer"
            />
          </>
        )}
      </div>

      <footer className="pb-safe flex flex-col gap-2 px-5 pb-6">
        {step === 'pays' && <PrimaryButton onClick={() => go('telephone')}>Continuer</PrimaryButton>}
        {step === 'telephone' && (
          <PrimaryButton disabled={phoneDigits.length < 8 || envoi} onClick={envoyerCode}>
            {envoi ? 'Envoi…' : 'Recevoir le code'}
          </PrimaryButton>
        )}
        {step === 'code' && (
          <PrimaryButton disabled={code.length < 4 || envoi} onClick={verifierCode}>
            Continuer
          </PrimaryButton>
        )}
        {step === 'motdepasse' && (
          <PrimaryButton disabled={motDePasse.length < 6 || envoi} onClick={validerMotDePasse}>
            {envoi ? 'Connexion…' : mode === 'connexion' ? 'Me connecter' : 'Créer mon compte'}
          </PrimaryButton>
        )}
        {step === 'profil' && (
          <PrimaryButton disabled={!prenom.trim()} onClick={() => go('vehicule')}>
            Continuer
          </PrimaryButton>
        )}
        {step === 'vehicule' && (
          <>
            <PrimaryButton disabled={!marque || !modele} onClick={() => go('localisation')}>
              Ajouter mon véhicule
            </PrimaryButton>
            <SkipButton
              onClick={() => {
                setMarque('')
                setModele('')
                go('localisation')
              }}
            >
              Plus tard
            </SkipButton>
          </>
        )}
        {step === 'localisation' && (
          <>
            <PrimaryButton
              onClick={() => {
                navigator.geolocation?.getCurrentPosition(
                  () => {},
                  () => {},
                )
                go('abonnement')
              }}
            >
              Autoriser la localisation
            </PrimaryButton>
            <SkipButton onClick={() => go('abonnement')}>Plus tard</SkipButton>
          </>
        )}
        {step === 'abonnement' && <PrimaryButton onClick={() => finish()}>Accéder à mon tableau de bord</PrimaryButton>}
      </footer>
    </main>
  )
}

function StepTitle({ title, text, center }: { title: string; text: string; center?: boolean }) {
  return (
    <div className={cn('flex flex-col gap-2', center && 'items-center')}>
      <h1 className="text-[28px] font-extrabold leading-tight text-balance">{title}</h1>
      <p className="text-base leading-relaxed text-muted-foreground text-pretty">{text}</p>
    </div>
  )
}

function SkipButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className="min-h-12 w-full rounded-2xl font-semibold text-muted-foreground transition active:scale-[0.98]" {...props} />
}

function TextField({
  label,
  value,
  onChange,
  ...rest
}: { label: string; value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-14 rounded-2xl bg-card px-4 text-base shadow-soft outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary"
        {...rest}
      />
    </label>
  )
}

function SelectField({ label, value, onChange, options, disabled }: { label: string; value: string; onChange: (v: string) => void; options: string[]; disabled?: boolean }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-14 appearance-none rounded-2xl bg-card px-4 text-base shadow-soft outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
      >
        <option value="">Sélectionner</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  )
}

function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <div className="relative" onClick={() => ref.current?.focus()}>
      <input
        ref={ref}
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="Code de vérification à 6 chiffres"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className="absolute inset-0 h-full w-full opacity-0"
      />
      <div className="grid grid-cols-6 gap-2" aria-hidden>
        {Array.from({ length: 6 }).map((_, i) => (
          <span
            key={i}
            className={cn(
              'flex aspect-square items-center justify-center rounded-2xl bg-card text-2xl font-bold shadow-soft',
              i === value.length && 'ring-2 ring-primary',
            )}
          >
            {value[i] ?? ''}
          </span>
        ))}
      </div>
    </div>
  )
}
