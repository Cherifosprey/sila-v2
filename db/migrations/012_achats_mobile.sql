-- Achats intégrés Google Play / App Store : une ligne par transaction vérifiée
-- côté serveur. Le reçu brut n'est jamais stocké en entier (uniquement les
-- champs utiles au contrôle et au renouvellement).
--
-- Migration additive et idempotente.

BEGIN;

CREATE TABLE IF NOT EXISTS achats_mobile (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  plateforme     text NOT NULL CHECK (plateforme IN ('android', 'ios')),
  produit        text NOT NULL,
  offre          offre NOT NULL,
  transaction_id text NOT NULL UNIQUE,
  statut         text NOT NULL DEFAULT 'actif'
                 CHECK (statut IN ('actif', 'expire', 'rembourse', 'annule')),
  expire_le      timestamptz,
  environnement  text NOT NULL DEFAULT 'test' CHECK (environnement IN ('test', 'production')),
  abonnement_id  uuid REFERENCES abonnements(id) ON DELETE SET NULL,
  cree_le        timestamptz NOT NULL DEFAULT now(),
  maj_le         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS achats_mobile_utilisateur
  ON achats_mobile (utilisateur_id, cree_le DESC);

COMMIT;
