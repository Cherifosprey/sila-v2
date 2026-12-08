import type { CapacitorConfig } from '@capacitor/cli'

// Architecture mobile SILA (Android + iOS).
//
// L'interface et le backend restent le Next.js rendu côté serveur : la coquille
// native charge une origine HTTPS unique (SILA_MOBILE_URL) et lui ajoute la
// couche native (GPS, achats, push, retour Android, zones sûres).
//
// Ce n'est pas une configuration de live reload : aucun serveur de
// développement n'est utilisé. L'URL est fournie au `cap sync` et la build de
// production pointe l'environnement public. Les ressources embarquées (www/)
// servent de coquille locale et de page hors ligne ; elles ne contiennent
// aucune logique métier ni aucun secret.

const brut = (process.env.SILA_MOBILE_URL || 'https://sila-v2-089e7540.base44.app').replace(/\/+$/, '')
const debug = process.env.SILA_MOBILE_DEBUG === '1'

// En production, seules les origines HTTPS sont acceptées. Une adresse locale
// en HTTP n'est tolérée qu'en build de débogage explicite.
const local = /^http:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?$/.test(brut)
if (!/^https:\/\//.test(brut) && !(debug && local)) {
  throw new Error('SILA_MOBILE_URL doit être une URL HTTPS (HTTP local uniquement avec SILA_MOBILE_DEBUG=1).')
}

const SERVEUR = brut
const HOTE = new URL(SERVEUR).hostname
const DOMAINES = [HOTE, `*.${HOTE}`]

const config: CapacitorConfig = {
  appId: 'gn.sila.app',
  appName: 'SILA',
  webDir: 'www',
  backgroundColor: '#0B0B0F',
  server: {
    url: SERVEUR,
    cleartext: false,
    errorPath: 'offline.html',
    androidScheme: 'https',
    iosScheme: 'https',
    allowNavigation: DOMAINES,
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    // Jamais de débogage WebView dans une build de production.
    webContentsDebuggingEnabled: debug,
    backgroundColor: '#0B0B0F',
  },
  ios: {
    contentInset: 'never',
    // Le contenu vient de l'origine distante : les domaines applicatifs ne
    // peuvent pas être limités sans casser la navigation Next.js.
    limitsNavigationsToAppBoundDomains: false,
    backgroundColor: '#0B0B0F',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#0B0B0F',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: false,
      splashImmersive: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0B0B0F',
      overlaysWebView: false,
    },
    Keyboard: {
      resize: 'native',
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
}

export default config
