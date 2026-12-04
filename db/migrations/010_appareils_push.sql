-- Appareils mobiles autorisés à recevoir les notifications push de SILA.
-- Migration additive : aucune table existante n'est modifiée.
-- Le jeton APNs / FCM est lié au compte connecté ; il est remplacé à chaque
-- réinstallation et supprimé à la déconnexion.

BEGIN;

CREATE TABLE IF NOT EXISTS appareils_push (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  jeton          text NOT NULL UNIQUE,
  plateforme     text NOT NULL CHECK (plateforme IN ('android', 'ios')),
  maj_le         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS appareils_push_utilisateur ON appareils_push (utilisateur_id);

COMMIT;
