-- Complète la table utilisateurs (état du compte et accès par mot de passe)
-- et crée les comptes de test sur une base neuve.
--
-- Idempotent : sur une base déjà en service, aucune donnée n'est modifiée
-- (colonnes déjà présentes, et le seed ne s'exécute que si la table est vide).
--
-- Connexion de test :
--   • Utilisateur      : numéro + code OTP Sakitoo (000000 en mode test), sans mot de passe.
--   • Administrateur   : +224123456789, code OTP Sakitoo puis mot de passe 999999
--                        hors production (ADMIN_PASSWORD en production).

BEGIN;

ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS pays text NOT NULL DEFAULT 'Guinée';
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS ville text NOT NULL DEFAULT 'Conakry';
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS statut text NOT NULL DEFAULT 'actif';
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS motif text;
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS mot_de_passe_hash text;

DO $$ BEGIN
  ALTER TABLE utilisateurs ADD CONSTRAINT utilisateurs_statut_check
    CHECK (statut IN ('actif', 'suspendu', 'banni'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

INSERT INTO utilisateurs (nom, telephone, commune, offre, role, pays, ville, mot_de_passe_hash)
SELECT v.nom, v.telephone, v.commune, v.offre, v.role, v.pays, v.ville,
       crypt(v.mot_de_passe, gen_salt('bf'))
FROM (VALUES
  ('Administrateur Sila', '+224123456789', 'Kaloum', 'pro'::offre, 'admin'::role_utilisateur, 'Guinée', 'Conakry', '999999')
) AS v(nom, telephone, commune, offre, role, pays, ville, mot_de_passe)
WHERE NOT EXISTS (SELECT 1 FROM utilisateurs);

COMMIT;
