# Instructions de test pour les équipes de validation (Google Play / App Review)

## 1. Compte de démonstration

L'authentification SILA se fait par **numéro de téléphone + code SMS**, puis mot de passe.

Un compte de revue doit être créé avant la soumission :

| Champ | Valeur |
| --- | --- |
| Numéro | à créer par l'éditeur (ex. `+224620000001`) |
| Mot de passe | à définir par l'éditeur (6 caractères minimum) |
| Code SMS | dépend du mode Sakitoo (voir §2) |

**Ne jamais placer le mot de passe dans le dépôt.** Il se saisit dans les notes de
revue d'App Store Connect et dans « Accès à l'application » de la Play Console.

## 2. Code SMS pendant la revue

Le mode test Sakitoo n'envoie aucun SMS et accepte le code `000000` pour les numéros
de test (`+224620000001` à `+224620000005`, `+224123456789`). En mode production, un
vrai SMS est envoyé et aucun code de contournement n'existe.

Pour la revue, deux options :

1. **Recommandé** — activer temporairement le mode test Sakitoo
   (`Administration → Intégrations API`, ou `SAKITOO_MODE=test`) et indiquer dans les
   notes : « Compte de démonstration : +224620000001, code SMS 000000, mot de passe
   fourni. Le mode SMS de démonstration est actif uniquement pendant la revue. »
2. Fournir un numéro réel joignable par l'équipe de revue (déconseillé : les
   validateurs Apple sont aux États-Unis).

Après la revue, repasser Sakitoo en production.

## 3. Parcours à vérifier

1. Ouverture : splash SILA puis accueil.
2. Onboarding : pays, numéro, code, mot de passe.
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
