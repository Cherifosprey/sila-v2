# Instructions de test pour les équipes de validation (Google Play / App Review)

## 1. Compte de démonstration

L'authentification SILA se fait par **numéro de téléphone + code OTP**, sans mot de passe.
Un compte de revue se crée directement dans l'application avec le numéro de l'éditeur.

| Champ | Valeur |
| --- | --- |
| Numéro | n'importe quel numéro au format valide |
| Mot de passe | aucun (l'OTP remplace le mot de passe) |
| Code OTP | `000000` en mode test Sakitoo (voir §2) |

Aucun mot de passe utilisateur n'est à fournir ni à conserver dans le dépôt.

## 2. Code OTP pendant la revue

Le mode test Sakitoo n'envoie aucun SMS et accepte le code `000000` pour tout numéro
au format valide. En mode production, un vrai SMS est envoyé et aucun code de
contournement n'existe.

Pour la revue :

1. Activer temporairement le mode test Sakitoo
   (`Administration → Intégrations API`, ou `SAKITOO_MODE=test`) et indiquer dans les
   notes : « Inscription et connexion par numéro + code OTP 000000. Aucun mot de
   passe. Le mode SMS de démonstration est actif uniquement pendant la revue. »
2. Le compte administrateur (`+224123456789`) exige en plus le mot de passe
   administrateur, fourni séparément dans les notes de revue.

Après la revue, repasser Sakitoo en production.

## 3. Parcours à vérifier

1. Ouverture : splash SILA puis accueil.
2. Onboarding : pays, numéro, code OTP, profil, véhicule, localisation, offre.
3. Accueil : cartes Trafic et Axes, planificateur de trajet.
4. Trafic : carte, filtres, état des axes.
5. Axes : liste, détail, prévisions.
6. Services : stations, pharmacies, hôtels, tourisme, distance depuis la position.
7. Profil : véhicules, abonnement, notifications, paramètres, documents légaux.
8. Autorisation de position : refus puis acceptation (l'app reste utilisable).
9. Mode avion : bandeau hors ligne, pages déjà visitées consultables.
10. Bouton retour Android : retour dans l'historique, double appui pour quitter.
11. Lien externe (site SILA) : ouverture dans le navigateur du système.

## 4. Points à signaler dans les notes de revue

- Aucune inscription payante n'est proposée dans l'application mobile : les
  abonnements SILA Ultime sont vendus sur le site web, conformément au plan de
  facturation intégrée décrit dans `docs/MOBILE-ARCHITECTURE.md` §4.
- La position n'est jamais utilisée en arrière-plan.
- Aucun compte requis pour consulter le trafic et les services.
- Suppression des données locales : `Paramètres → Tout supprimer sur cet appareil`.

## 5. Coordonnées de contact pour la revue

- Contact technique : corporationsila@gmail.com
- Délai de réponse : 48 h ouvrées
