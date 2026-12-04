import type { CapacitorConfig } from '@capacitor/cli'

// URL du backend + interface Next.js commun aux trois plateformes (web, Android, iOS).
// Aucune adresse n'est codée en dur : elle est fournie au moment du `cap sync`
// (SILA_MOBILE_URL), ce qui permet de viser un environnement de test isolé ou la production.
const SERVEUR = (process.env.SILA_MOBILE_URL || 'https://sila.gn').replace(/\/+$/, '')
const DOMAINES = ['sila.gn', '*.sila.gn']

const config: CapacitorConfig = {
  appId: 'gn.sila.app',
  appName: 'SILA',
  webDir: 'www',
  backgroundColor: '#0B0B0F',
  server: {
    // SILA reste un Next.js rendu côté serveur : la coquille native charge cette origine
    // unique et lui ajoute la couche native (GPS, push, retour Android, zones sûres...).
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
    webContentsDebuggingEnabled: process.env.SILA_MOBILE_DEBUG === '1',
  },
  ios: {
    contentInset: 'never',
    limitsNavigationsToAppBoundDomains: false,
    backgroundColor: '#0B0B0F',
    scheme: 'sila',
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
