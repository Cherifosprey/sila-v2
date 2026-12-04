# Captures d'écran pour les stores

Captures **réelles** de l'application en cours d'exécution (Next.js servi localement),
prises sans compte, au format téléphone, sans l'indicateur de développement Next.js.

## Fichiers livrés

| Dossier | Dimensions | Usage |
| --- | --- | --- |
| `store/screenshots/android/` | 1080 × 1920 | Google Play (format 9:16) |
| `store/screenshots/ios-6.9/` | 1290 × 2796 | App Store — iPhone 6,9" (obligatoire) |
| `store/screenshots/ios-6.5/` | 1242 × 2688 | App Store — iPhone 6,5" |

Chaque dossier contient six écrans :

1. `01-bienvenue` — écran d'accueil de l'onboarding.
2. `02-trafic` — circulation en direct et répartition des états.
3. `03-itineraire` — carte, calcul de trajet, modes de déplacement.
4. `04-axes` — liste des axes suivis.
5. `05-previsions` — prévisions par axe.
6. `06-services` — services à proximité.

## Ordre conseillé dans les fiches

`03-itineraire` (carte), `02-trafic`, `05-previsions`, `04-axes`, `06-services`, `01-bienvenue`.

## Régénérer les captures

```bash
# serveur Next.js local sur le port 3000, puis :
npx playwright screenshot --device="iPhone 15 Pro Max" http://localhost:3000/traffic capture.png
```

Ou avec le script utilisé pour ces fichiers : Chromium headless, viewport
360 × 640 / 430 × 932 / 414 × 896, `deviceScaleFactor: 3`, locale `fr-FR`,
masquage de `nextjs-portal` (indicateur de développement), conversion JPEG qualité 90.

## À compléter avant publication

- Image de présentation Google Play 1024 × 500 (à produire depuis `public/images/conakry-hero.webp`).
- Captures iPad si l'application est proposée sur iPad (elle est actuellement
  optimisée téléphone, portrait).
- Captures avec un compte connecté (garage, abonnement) si la fiche doit les montrer.
