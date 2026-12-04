-- Paiements Chap Chap Pay : une ligne par tentative de paiement d'un abonnement.
-- L'activation de l'abonnement se fait uniquement quand Chap Chap Pay confirme
-- le paiement (webhook signé ou vérification serveur), jamais depuis le navigateur.

CREATE TABLE IF NOT EXISTS paiements (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id    uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  offre             offre NOT NULL,
  montant_gnf       bigint NOT NULL CHECK (montant_gnf > 0),
  devise            text NOT NULL DEFAULT 'GNF',
  moyen_paiement    text,                                  -- rempli à la confirmation
  reference_interne text NOT NULL UNIQUE,                   -- order_id envoyé à Chap Chap Pay
  reference_ccp     text UNIQUE,                            -- operation_id Chap Chap Pay
  statut            text NOT NULL DEFAULT 'en_attente'
                    CHECK (statut IN ('en_attente', 'en_cours', 'reussi', 'echoue', 'annule', 'expire', 'erreur')),
  environnement     text NOT NULL DEFAULT 'test' CHECK (environnement IN ('test', 'production')),
  url_paiement      text,
  moyens            jsonb NOT NULL DEFAULT '[]'::jsonb,     -- moyens proposés par Chap Chap Pay
  abonnement_id     uuid REFERENCES abonnements(id) ON DELETE SET NULL,
  debut_abonnement  timestamptz,
  fin_abonnement    timestamptz,
  derniere_erreur   text,
  cree_le           timestamptz NOT NULL DEFAULT now(),
  confirme_le       timestamptz,
  maj_le            timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS paiements_utilisateur ON paiements (utilisateur_id, cree_le DESC);
CREATE INDEX IF NOT EXISTS paiements_statut ON paiements (statut, cree_le DESC);
