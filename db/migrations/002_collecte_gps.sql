-- Sila : collecte GPS « Je bouge » et consentements.
-- Correspond aux types de lib/sila-collecte.ts (TrajetLocal, SegmentMesure, Consentement).
-- Aujourd'hui ces donnees restent sur le telephone (localStorage). Une route API
-- POST /api/collecte doit recevoir les elements dont synchronise = false et les inserer ici.

CREATE TABLE trajets (
  id              text PRIMARY KEY,                    -- identifiant genere sur l'appareil
  utilisateur_id  uuid REFERENCES utilisateurs(id) ON DELETE CASCADE,
  debut           timestamptz NOT NULL,
  fin             timestamptz NOT NULL,
  distance_km     numeric(8,3) NOT NULL,
  vitesse_moyenne numeric(6,2) NOT NULL,               -- km/h
  recu_le         timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE trajets_points (
  trajet_id    text NOT NULL REFERENCES trajets(id) ON DELETE CASCADE,
  t            timestamptz NOT NULL,
  lat          double precision NOT NULL,
  lng          double precision NOT NULL,
  precision_m  real NOT NULL,
  vitesse      real,                                   -- m/s fourni par le GPS, peut etre nul
  axe          text,                                   -- axe rattache (map matching), nul si hors reseau
  segment      int,
  distance_axe real,
  PRIMARY KEY (trajet_id, t)
);

-- Mesures agregees par section d'axe : c'est la table qui alimente le trafic collectif.
CREATE TABLE segments_mesures (
  id             text PRIMARY KEY,
  utilisateur_id uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  axe            text NOT NULL,
  segment        int NOT NULL,
  debut          timestamptz NOT NULL,
  fin            timestamptz NOT NULL,
  vitesse_kmh    numeric(6,2) NOT NULL CHECK (vitesse_kmh BETWEEN 0 AND 140),
  recu_le        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE consentements (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id uuid REFERENCES utilisateurs(id) ON DELETE CASCADE,
  type           text NOT NULL CHECK (type IN ('collecte-position')),
  accorde        boolean NOT NULL,
  date           timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ON trajets (utilisateur_id, debut DESC);
CREATE INDEX ON segments_mesures (axe, segment, fin DESC);
CREATE INDEX ON consentements (utilisateur_id, date DESC);

-- Vue utilisee pour l'etat du trafic : vitesse mediane des 30 dernieres minutes par section.
-- Regle d'affichage (lib/sila-fraicheur.ts) : moins de 3 mesures = « donnees insuffisantes ».
CREATE VIEW trafic_recent AS
SELECT axe,
       segment,
       count(*)                                                  AS mesures,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY vitesse_kmh)  AS vitesse_mediane,
       max(fin)                                                  AS derniere_mesure
FROM segments_mesures
WHERE fin > now() - interval '30 minutes'
GROUP BY axe, segment;
