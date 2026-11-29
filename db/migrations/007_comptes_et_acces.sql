-- Complète la table utilisateurs (état du compte et accès par mot de passe)
-- et crée les comptes de test sur une base neuve.
--
-- Idempotent : sur une base déjà en service, aucune donnée n'est modifiée
-- (colonnes déjà présentes, et le seed ne s'exécute que si la table est vide).
--
-- Connexion de test :
--   • Utilisateur      : code SMS 123456 (comptes +224620000001 à +224620000005)
--   • Administrateur   : code SMS 9999 sur +224123456789, ou mot de passe 999999
--                        sur /connexion-admin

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
  ('Administrateur Sila', '+224123456789', 'Kaloum', 'pro'::offre, 'admin'::role_utilisateur, 'Guinée', 'Conakry', '999999'),
  ('Mamadou Diallo',      '+224620000001', 'Kaloum', 'standard'::offre, 'utilisateur'::role_utilisateur, 'Guinée', 'Conakry', 'sila2026'),
  ('Fatoumata Bah',       '+224620000002', 'Dixinn', 'ultime'::offre,   'utilisateur'::role_utilisateur, 'Guinée', 'Conakry', 'sila2026'),
  ('Alpha Camara',        '+224620000003', 'Matoto', 'pro'::offre,      'utilisateur'::role_utilisateur, 'Guinée', 'Conakry', 'sila2026'),
  ('Sékou Barry',         '+224620000004', 'Ratoma', 'pro'::offre,      'utilisateur'::role_utilisateur, 'Guinée', 'Conakry', 'sila2026'),
  ('Mariama Sow',         '+224620000005', 'Matam',  'data'::offre,     'utilisateur'::role_utilisateur, 'Guinée', 'Conakry', 'sila2026')
) AS v(nom, telephone, commune, offre, role, pays, ville, mot_de_passe)
WHERE NOT EXISTS (SELECT 1 FROM utilisateurs);

COMMIT;
