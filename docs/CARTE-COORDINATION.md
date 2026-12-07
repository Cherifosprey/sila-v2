# Coordination de la carte SILA (audit du 07/12/2026)

Sources : classeurs `SILA_Audit_Approfondi`, `SILA_Axes_et_Troncons_TOTALITE`, `SILA_Livrable_Complet` et les PDF d'analyse du 03/12/2026. Contrôles faits contre OpenStreetMap (routage OSRM et Overpass).

## Ce qui est branché

| Sujet | Fichier | État |
| --- | --- | --- |
| 5 axes, 44 tronçons, 45 carrefours | `lib/sila-network.ts` | carrefours recalés sur la route OSM la plus proche |
| Tracés routiers | `lib/sila-roads.ts` | un tracé OSM par segment, début et fin exactement sur les carrefours (0 rupture) |
| Liaisons de quartier | `lib/sila-roads.ts` (`LIAISONS`) | 21 rues confirmées par OSM ; 16 « raccords » inventés écartés |
| Itinéraires | `lib/sila-route-planner.ts` | suivent les rues, durée = durée à vide × coefficient du tronçon à l'heure choisie |
| Trafic horaire | `lib/sila-trafic-data.ts`, `lib/sila-trafic-horaire.ts` | 41 tronçons × 7 jours × 24 h (6 888 valeurs) |
| POI | `lib/sila-poi-data.ts`, `lib/sila-poi.ts` | 2 002 fiches, chacune rattachée à son tronçon le plus proche |

L'état affiché d'un tronçon (fluide / ralenti / dense), sa durée et le temps d'un itinéraire suivent maintenant le jour et l'heure (Guinée, UTC+0). Fluide < 1,2 ; ralenti 1,2–1,8 ; dense ≥ 1,8.

## Contrôles réalisés

- Connexité : les 45 carrefours sont reliés au Pont du 8 Novembre.
- Itinéraires : 1 980 trajets (toutes paires de carrefours) calculés, 0 échec, aucun trou entre deux tracés.
- POI : 26 fiches hors du rayon de 50 km exclues ; 18 doublons (même catégorie, même nom, moins de 40 m) fusionnés ; 2 002 conservées. 7 sont à plus de 250 m de toute route : à confirmer sur le terrain (`POIS_A_VERIFIER`).

## Écarts à valider sur le terrain

1. **Carrefours initialement hors voirie** (position de départ à plus de 150 m de toute route) : Kobaya (830 m), Lambanyi Centre (720 m), Matoto Centre (420 m), Sonfonia Gare (405 m), Minière / Camp Boiro (400 m), Foulamadina (225 m), Kaporo Rails (170 m), Yimbaya / Tanéné (160 m). Ils sont recalés sur la route la plus proche, mais le vrai carrefour nommé reste à confirmer au relevé GPS.
2. **Tronçons au détour OSM supérieur à ×1,7** le vol d'oiseau : 101, 103, 201, 203, 204, 205, 207, 208, 301 et la seconde partie de 401 (Bellevue → Dixinn Bora). Leur tracé est affiché, mais leur distance reste l'estimation vol d'oiseau ×1,25. Le tronçon 208 est annoncé à 0,6 km dans le PDF alors que ses deux carrefours sont à 2,1 km : l'un des deux est probablement mal placé.
3. **Transversales 405 (T5), 406 (T6), 408 (T8)** : absentes de la grille de trafic (41 tronçons). Elles reçoivent la moyenne des autres transversales, c'est une estimation.
4. **Kissosso et Sangoyah** (bouts de T5 et T6) n'ont aucune rue confirmée vers G2 (détour OSM de 4,6 à 5,9 km) : ils restent des impasses jusqu'au relevé.
5. **Précision du trafic : non mesurée.** Les coefficients sont des estimations expertes. Aucun chiffre de 90 % ne peut être annoncé avant un test avec des trajets GPS horodatés (voir l'onglet `Plan_Validation_90`).
6. Les signalements affichés sur certains tronçons (`DEMO_SIGNALEMENTS`) restent des données de démonstration.

## Régénérer

Les tracés, distances et liaisons sont générés par routage OSM à partir des coordonnées de `NOEUDS_GPS` ; les profils horaires viennent de l'onglet `Trafic_Horaire_Complet`. Après tout changement de carrefour, relancer le routage puis vérifier qu'il n'y a ni rupture de tracé ni carrefour isolé (`auditReseau()` dans `lib/sila-route-planner.ts`).
