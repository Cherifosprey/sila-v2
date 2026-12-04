'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'

// Couche native de SILA (Android + iOS).
// Le pont Capacitor est injecté par la coquille mobile dans la page servie par
// Next.js : ce composant ne fait rien sur le web (window.Capacitor absent).
// Aucun secret, aucune clé et aucune route serveur n'est embarqué ici.

type Gestionnaire = { remove: () => Promise<void> | void }
type Plugin = {
  addListener?: (evenement: string, rappel: (donnees: Record<string, unknown>) => void) => Promise<Gestionnaire> | Gestionnaire
  [methode: string]: unknown
}
type Pont = {
  isNativePlatform?: () => boolean
  getPlatform?: () => string
  Plugins?: Record<string, Plugin | undefined>
}

declare global {
  interface Window {
    Capacitor?: Pont
  }
}

const pont = (): Pont | undefined => (typeof window === 'undefined' ? undefined : window.Capacitor)
const estNatif = () => Boolean(pont()?.isNativePlatform?.())
const plugin = (nom: string) => pont()?.Plugins?.[nom]

async function appel<T = unknown>(nom: string, methode: string, options?: Record<string, unknown>): Promise<T | undefined> {
  const p = plugin(nom) as Record<string, ((o?: Record<string, unknown>) => Promise<T>) | undefined> | undefined
  const f = p?.[methode]
  if (typeof f !== 'function') return undefined
  try {
    return await f.call(p, options)
  } catch {
    return undefined
  }
}

async function ecouter(nom: string, evenement: string, rappel: (d: Record<string, unknown>) => void) {
  const p = plugin(nom)
  if (!p?.addListener) return
  try {
    await p.addListener(evenement, rappel)
  } catch {
    /* plugin absent de la build */
  }
}

const DOMAINES_SILA = /(^|\.)sila\.gn$/i

function lienExterne(url: string) {
  try {
    const u = new URL(url)
    return (u.protocol === 'http:' || u.protocol === 'https:') && !DOMAINES_SILA.test(u.hostname) && u.hostname !== window.location.hostname
  } catch {
    return false
  }
}

export function NativeRuntime() {
  const pathname = usePathname()
  const router = useRouter()
  const chemin = useRef(pathname)
  const dernierRetour = useRef(0)
  const [horsLigne, setHorsLigne] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    chemin.current = pathname
  }, [pathname])

  // Zones sûres, barre d'état et écran de démarrage.
  useEffect(() => {
    if (!estNatif()) return
    document.documentElement.dataset.native = pont()?.getPlatform?.() ?? 'native'
    appel('StatusBar', 'setStyle', { style: 'DARK' })
    if (pont()?.getPlatform?.() === 'android') {
      appel('StatusBar', 'setOverlaysWebView', { overlay: false })
    }
    const t = window.setTimeout(() => appel('SplashScreen', 'hide'), 250)
    return () => window.clearTimeout(t)
  }, [])

  // Bouton retour Android : retour dans l'historique, double appui pour quitter.
  useEffect(() => {
    if (!estNatif()) return
    let gestionnaire: Gestionnaire | undefined
    const retour = () => {
      if (chemin.current !== '/' && chemin.current !== '/connexion-admin' && window.history.length > 1) {
        window.history.back()
        return
      }
      const maintenant = Date.now()
      if (maintenant - dernierRetour.current < 2000) {
        appel('App', 'exitApp')
        return
      }
      dernierRetour.current = maintenant
      setMessage('Appuyez à nouveau sur retour pour quitter SILA')
      window.setTimeout(() => setMessage(null), 2200)
    }
    Promise.resolve(plugin('App')?.addListener?.('backButton', retour)).then((g) => {
      gestionnaire = g as Gestionnaire | undefined
    })
    return () => {
      gestionnaire?.remove?.()
    }
  }, [])

  // Liens externes : navigateur du système, jamais dans la WebView de l'application.
  useEffect(() => {
    if (!estNatif()) return
    const surClic = (e: MouseEvent) => {
      const cible = e.target as HTMLElement | null
      const ancre = cible?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!ancre) return
      const href = ancre.getAttribute('href') ?? ''
      if (!lienExterne(href)) return
      e.preventDefault()
      appel('Browser', 'open', { url: href, presentationStyle: 'popover' })
    }
    document.addEventListener('click', surClic, true)
    return () => document.removeEventListener('click', surClic, true)
  }, [])

  // Liens profonds : sila://… et https://sila.gn/… restent dans l'application.
  useEffect(() => {
    if (!estNatif()) return
    let gestionnaire: Gestionnaire | undefined
    Promise.resolve(
      plugin('App')?.addListener?.('appUrlOpen', (donnees) => {
        const url = typeof donnees.url === 'string' ? donnees.url : ''
        if (!url) return
        try {
          const u = new URL(url)
          if (u.protocol === 'sila:' || DOMAINES_SILA.test(u.hostname)) {
            router.push(`${u.pathname}${u.search}${u.hash}`)
          } else {
            appel('Browser', 'open', { url })
          }
        } catch {
          /* lien illisible : ignoré */
        }
      }),
    ).then((g) => {
      gestionnaire = g as Gestionnaire | undefined
    })
    return () => {
      gestionnaire?.remove?.()
    }
  }, [router])

  // État du réseau : bandeau hors ligne, reprise automatique au retour du signal.
  useEffect(() => {
    if (!estNatif()) return
    let gestionnaire: Gestionnaire | undefined
    appel<{ connected: boolean }>('Network', 'getStatus').then((etat) => {
      if (etat) setHorsLigne(!etat.connected)
    })
    Promise.resolve(
      plugin('Network')?.addListener?.('networkStatusChange', (etat) => {
        setHorsLigne(etat.connected === false)
      }),
    ).then((g) => {
      gestionnaire = g as Gestionnaire | undefined
    })
    return () => {
      gestionnaire?.remove?.()
    }
  }, [])

  // Notifications push : jeton APNs / FCM enregistré pour le compte connecté.
  useEffect(() => {
    if (!estNatif()) return
    const enregistrer = async () => {
      const p = plugin('PushNotifications') as
        | (Plugin & { checkPermissions?: () => Promise<{ receive: string }>; requestPermissions?: () => Promise<{ receive: string }>; register?: () => Promise<void> })
        | undefined
      if (!p?.register) return
      let autorisation = (await p.checkPermissions?.())?.receive ?? 'prompt'
      if (autorisation === 'prompt' || autorisation === 'prompt-with-rationale') {
        autorisation = (await p.requestPermissions?.())?.receive ?? autorisation
      }
      if (autorisation !== 'granted') return
      await ecouter('PushNotifications', 'registration', (jeton) => {
        const valeur = typeof jeton.value === 'string' ? jeton.value : ''
        if (!valeur) return
        void fetch('/api/mobile/appareils', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jeton: valeur, plateforme: pont()?.getPlatform?.() ?? 'android' }),
        }).catch(() => undefined)
      })
      await p.register()
    }
    void enregistrer()
  }, [])

  if (!horsLigne && !message) return null

  return (
    <>
      {horsLigne && (
        <div role="status" className="fixed inset-x-0 top-0 z-[70] bg-deep px-4 pt-safe pb-2 text-center text-xs font-semibold text-deep-foreground">
          Hors connexion — les données déjà chargées restent consultables
        </div>
      )}
      {message && (
        <div role="status" className="fixed inset-x-0 bottom-24 z-[70] mx-auto w-fit rounded-full bg-deep px-4 py-2 text-xs font-semibold text-deep-foreground shadow-lift">
          {message}
        </div>
      )}
    </>
  )
}
