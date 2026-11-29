-- SILA · Module Flotte Pro, demandes de transport et catalogue automobile.
-- PostgreSQL 14+. Idempotent : peut être rejoué sans erreur.
--
-- Sécurité : RLS activée sur toutes les tables. L'application ouvre une transaction par
-- requête et y fixe l'identité avec :
--   SELECT set_config('app.user_id', '<id utilisateur>', true);
--   SELECT set_config('app.role', 'admin', true);   -- uniquement pour l'administration
-- (voir lib/server/flotte-store.ts). Le rôle PostgreSQL utilisé par l'app NE DOIT PAS être
-- superuser ni avoir BYPASSRLS, sinon les politiques ci-dessous sont ignorées.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION sila_user_id() RETURNS text
  LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.user_id', true), '') $$;

CREATE OR REPLACE FUNCTION sila_est_admin() RETURNS boolean
  LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('app.role', true), '') = 'admin' $$;

-- ---------------------------------------------------------------- Catalogue
CREATE TABLE IF NOT EXISTS vehicule_categories (
  id          serial PRIMARY KEY,
  nom         text NOT NULL UNIQUE CHECK (length(trim(nom)) BETWEEN 2 AND 60),
  ordre       int  NOT NULL DEFAULT 100,
  actif       boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS vehicule_marques (
  id          serial PRIMARY KEY,
  nom         text NOT NULL UNIQUE CHECK (length(trim(nom)) BETWEEN 1 AND 60),
  prioritaire boolean NOT NULL DEFAULT false,
  actif       boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS vehicule_modeles (
  id          serial PRIMARY KEY,
  marque_id   int  NOT NULL REFERENCES vehicule_marques(id) ON DELETE RESTRICT,
  nom         text NOT NULL CHECK (length(trim(nom)) BETWEEN 1 AND 80),
  actif       boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (marque_id, nom)
);
CREATE INDEX IF NOT EXISTS vehicule_modeles_marque_idx ON vehicule_modeles (marque_id) WHERE actif;

-- ---------------------------------------------------------------- Entreprises et abonnements
CREATE TABLE IF NOT EXISTS flotte_entreprises (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proprietaire_id text NOT NULL UNIQUE,
  nom             text NOT NULL CHECK (length(trim(nom)) BETWEEN 2 AND 120),
  telephone       text NOT NULL,
  email           text,
  ville           text,
  description     text,
  zones           text[] NOT NULL DEFAULT '{}',
  marchandises    text[] NOT NULL DEFAULT '{}',
  categories      text[] NOT NULL DEFAULT '{}',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS flotte_abonnements (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id  uuid NOT NULL REFERENCES flotte_entreprises(id) ON DELETE CASCADE,
  statut         text NOT NULL CHECK (statut IN ('actif', 'expire', 'annule')),
  debut          timestamptz NOT NULL DEFAULT now(),
  fin            timestamptz NOT NULL,
  reference_paiement text,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS flotte_abonnements_entreprise_idx ON flotte_abonnements (entreprise_id, fin DESC);

-- Un abonnement expiré coupe l'accès au tableau de bord mais ne supprime aucune donnée.
CREATE OR REPLACE FUNCTION flotte_abonnement_actif(eid uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM flotte_abonnements a
    WHERE a.entreprise_id = eid AND a.statut = 'actif' AND a.fin > now()
  )
$$;

CREATE OR REPLACE FUNCTION flotte_mon_entreprise() RETURNS uuid
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM flotte_entreprises WHERE proprietaire_id = sila_user_id()
$$;

-- ---------------------------------------------------------------- Parc automobile
CREATE TABLE IF NOT EXISTS flotte_vehicules (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id   uuid NOT NULL REFERENCES flotte_entreprises(id) ON DELETE CASCADE,
  marque_id       int  NOT NULL REFERENCES vehicule_marques(id),
  modele_id       int  NOT NULL REFERENCES vehicule_modeles(id),
  annee           int  CHECK (annee BETWEEN 1950 AND 2100),
  categorie       text NOT NULL,
  immatriculation text NOT NULL,
  capacite_kg     int  CHECK (capacite_kg >= 0),
  places          int  CHECK (places >= 0),
  photo_url       text,
  disponible      boolean NOT NULL DEFAULT true,
  infos           text,
  supprime_le     timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS flotte_vehicules_immat_uniq
  ON flotte_vehicules (entreprise_id, upper(immatriculation)) WHERE supprime_le IS NULL;

-- ---------------------------------------------------------------- Demandes de transport
CREATE TABLE IF NOT EXISTS transport_demandes (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id             text NOT NULL,
  nom                   text NOT NULL CHECK (length(trim(nom)) BETWEEN 2 AND 120),
  telephone             text NOT NULL CHECK (length(telephone) BETWEEN 6 AND 30),
  description           text NOT NULL CHECK (length(description) BETWEEN 3 AND 1000),
  categorie_marchandise text NOT NULL,
  type_vehicule         text NOT NULL,
  quantite              text NOT NULL,
  poids_kg              int  CHECK (poids_kg >= 0),
  depart                text NOT NULL,
  destination           text NOT NULL,
  zone                  text NOT NULL,
  date_souhaitee        date NOT NULL,
  infos                 text,
  statut                text NOT NULL DEFAULT 'en-attente' CHECK (statut IN
                          ('en-attente', 'recue', 'en-traitement', 'offre-proposee', 'acceptee', 'refusee', 'terminee')),
  tarif_gnf             bigint CHECK (tarif_gnf > 0),
  entreprise_id         uuid REFERENCES flotte_entreprises(id) ON DELETE SET NULL,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS transport_demandes_client_idx ON transport_demandes (client_id, created_at DESC);

-- Professionnels à qui la demande a été transmise (zone, marchandise, catégorie de véhicule).
CREATE TABLE IF NOT EXISTS transport_demande_destinataires (
  demande_id     uuid NOT NULL REFERENCES transport_demandes(id) ON DELETE CASCADE,
  entreprise_id  uuid NOT NULL REFERENCES flotte_entreprises(id) ON DELETE CASCADE,
  decision       text NOT NULL DEFAULT 'nouvelle' CHECK (decision IN ('nouvelle', 'vue', 'refusee')),
  created_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (demande_id, entreprise_id)
);
CREATE INDEX IF NOT EXISTS transport_dest_entreprise_idx ON transport_demande_destinataires (entreprise_id);

CREATE TABLE IF NOT EXISTS transport_statut_historique (
  id             bigserial PRIMARY KEY,
  demande_id     uuid NOT NULL REFERENCES transport_demandes(id) ON DELETE CASCADE,
  statut         text NOT NULL,
  auteur         text NOT NULL CHECK (auteur IN ('client', 'pro', 'systeme')),
  entreprise_id  uuid REFERENCES flotte_entreprises(id) ON DELETE SET NULL,
  tarif_gnf      bigint,
  note           text,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS transport_historique_demande_idx ON transport_statut_historique (demande_id, created_at);

CREATE TABLE IF NOT EXISTS flotte_notifications (
  id                bigserial PRIMARY KEY,
  destinataire_type text NOT NULL CHECK (destinataire_type IN ('client', 'entreprise')),
  destinataire_id   text NOT NULL,
  demande_id        uuid REFERENCES transport_demandes(id) ON DELETE CASCADE,
  titre             text NOT NULL,
  texte             text NOT NULL,
  lu                boolean NOT NULL DEFAULT false,
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS flotte_notifications_dest_idx
  ON flotte_notifications (destinataire_type, destinataire_id, created_at DESC);

-- ---------------------------------------------------------------- RLS
ALTER TABLE vehicule_categories              ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicule_marques                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicule_modeles                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE flotte_entreprises               ENABLE ROW LEVEL SECURITY;
ALTER TABLE flotte_abonnements               ENABLE ROW LEVEL SECURITY;
ALTER TABLE flotte_vehicules                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE transport_demandes               ENABLE ROW LEVEL SECURITY;
ALTER TABLE transport_demande_destinataires  ENABLE ROW LEVEL SECURITY;
ALTER TABLE transport_statut_historique      ENABLE ROW LEVEL SECURITY;
ALTER TABLE flotte_notifications             ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['vehicule_categories','vehicule_marques','vehicule_modeles','flotte_entreprises',
    'flotte_abonnements','flotte_vehicules','transport_demandes','transport_demande_destinataires',
    'transport_statut_historique','flotte_notifications']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS admin_tout ON %I', t);
    EXECUTE format('CREATE POLICY admin_tout ON %I FOR ALL USING (sila_est_admin()) WITH CHECK (sila_est_admin())', t);
  END LOOP;
END $$;

-- Catalogue : lecture publique des éléments actifs, écriture admin uniquement.
DROP POLICY IF EXISTS lecture_publique ON vehicule_categories;
CREATE POLICY lecture_publique ON vehicule_categories FOR SELECT USING (actif);
DROP POLICY IF EXISTS lecture_publique ON vehicule_marques;
CREATE POLICY lecture_publique ON vehicule_marques FOR SELECT USING (actif);
DROP POLICY IF EXISTS lecture_publique ON vehicule_modeles;
CREATE POLICY lecture_publique ON vehicule_modeles FOR SELECT USING (actif);

-- Entreprise : le propriétaire lit et modifie la sienne.
DROP POLICY IF EXISTS proprietaire ON flotte_entreprises;
CREATE POLICY proprietaire ON flotte_entreprises FOR ALL
  USING (proprietaire_id = sila_user_id()) WITH CHECK (proprietaire_id = sila_user_id());

-- Abonnement : lecture seule pour le propriétaire (création par le paiement ou l'admin).
DROP POLICY IF EXISTS proprietaire_lecture ON flotte_abonnements;
CREATE POLICY proprietaire_lecture ON flotte_abonnements FOR SELECT
  USING (entreprise_id = flotte_mon_entreprise());

-- Véhicules : réservés à l'entreprise, abonnement actif requis pour écrire.
DROP POLICY IF EXISTS entreprise_lecture ON flotte_vehicules;
CREATE POLICY entreprise_lecture ON flotte_vehicules FOR SELECT
  USING (entreprise_id = flotte_mon_entreprise());
DROP POLICY IF EXISTS entreprise_ecriture ON flotte_vehicules;
CREATE POLICY entreprise_ecriture ON flotte_vehicules FOR INSERT
  WITH CHECK (entreprise_id = flotte_mon_entreprise() AND flotte_abonnement_actif(entreprise_id));
DROP POLICY IF EXISTS entreprise_maj ON flotte_vehicules;
CREATE POLICY entreprise_maj ON flotte_vehicules FOR UPDATE
  USING (entreprise_id = flotte_mon_entreprise() AND flotte_abonnement_actif(entreprise_id));

-- Demandes : le client voit les siennes ; un pro ne voit que celles qui lui ont été transmises,
-- avec un abonnement actif, et plus celles acceptées par une autre entreprise.
DROP POLICY IF EXISTS client_lecture ON transport_demandes;
CREATE POLICY client_lecture ON transport_demandes FOR SELECT USING (client_id = sila_user_id());
DROP POLICY IF EXISTS client_creation ON transport_demandes;
CREATE POLICY client_creation ON transport_demandes FOR INSERT
  WITH CHECK (client_id = sila_user_id() AND statut = 'en-attente' AND entreprise_id IS NULL);
DROP POLICY IF EXISTS client_maj ON transport_demandes;
CREATE POLICY client_maj ON transport_demandes FOR UPDATE USING (client_id = sila_user_id());

DROP POLICY IF EXISTS pro_lecture ON transport_demandes;
CREATE POLICY pro_lecture ON transport_demandes FOR SELECT USING (
  flotte_abonnement_actif(flotte_mon_entreprise())
  AND EXISTS (SELECT 1 FROM transport_demande_destinataires d
              WHERE d.demande_id = id AND d.entreprise_id = flotte_mon_entreprise())
  AND (entreprise_id IS NULL OR entreprise_id = flotte_mon_entreprise())
);
DROP POLICY IF EXISTS pro_maj ON transport_demandes;
CREATE POLICY pro_maj ON transport_demandes FOR UPDATE USING (
  flotte_abonnement_actif(flotte_mon_entreprise())
  AND EXISTS (SELECT 1 FROM transport_demande_destinataires d
              WHERE d.demande_id = id AND d.entreprise_id = flotte_mon_entreprise())
  AND (entreprise_id IS NULL OR entreprise_id = flotte_mon_entreprise())
);

DROP POLICY IF EXISTS pro_destinataire ON transport_demande_destinataires;
CREATE POLICY pro_destinataire ON transport_demande_destinataires FOR ALL
  USING (entreprise_id = flotte_mon_entreprise()) WITH CHECK (entreprise_id = flotte_mon_entreprise());
-- Le routage à la création est fait par la fonction SECURITY DEFINER ci-dessous.

DROP POLICY IF EXISTS historique_lecture ON transport_statut_historique;
CREATE POLICY historique_lecture ON transport_statut_historique FOR SELECT USING (
  EXISTS (SELECT 1 FROM transport_demandes t WHERE t.id = demande_id)  -- hérite des politiques de transport_demandes
);
DROP POLICY IF EXISTS historique_ajout ON transport_statut_historique;
CREATE POLICY historique_ajout ON transport_statut_historique FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM transport_demandes t WHERE t.id = demande_id)
);

DROP POLICY IF EXISTS notif_lecture ON flotte_notifications;
CREATE POLICY notif_lecture ON flotte_notifications FOR SELECT USING (
  (destinataire_type = 'client' AND destinataire_id = sila_user_id())
  OR (destinataire_type = 'entreprise' AND destinataire_id = flotte_mon_entreprise()::text)
);
DROP POLICY IF EXISTS notif_maj ON flotte_notifications;
CREATE POLICY notif_maj ON flotte_notifications FOR UPDATE USING (
  (destinataire_type = 'client' AND destinataire_id = sila_user_id())
  OR (destinataire_type = 'entreprise' AND destinataire_id = flotte_mon_entreprise()::text)
);

-- Transmission d'une nouvelle demande aux professionnels pertinents + notifications.
-- Critères : abonnement actif, zone couverte, marchandise acceptée, catégorie de véhicule proposée
-- (une liste vide côté entreprise signifie « tout accepter »).
CREATE OR REPLACE FUNCTION flotte_router_demande(did uuid) RETURNS int
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d transport_demandes; n int;
BEGIN
  SELECT * INTO d FROM transport_demandes WHERE id = did AND client_id = sila_user_id();
  IF NOT FOUND THEN RAISE EXCEPTION 'demande introuvable'; END IF;

  INSERT INTO transport_demande_destinataires (demande_id, entreprise_id)
  SELECT d.id, e.id FROM flotte_entreprises e
  WHERE flotte_abonnement_actif(e.id)
    AND (cardinality(e.zones) = 0 OR d.zone = ANY (e.zones))
    AND (cardinality(e.marchandises) = 0 OR d.categorie_marchandise = ANY (e.marchandises))
    AND (cardinality(e.categories) = 0 OR d.type_vehicule = ANY (e.categories))
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;

  INSERT INTO flotte_notifications (destinataire_type, destinataire_id, demande_id, titre, texte)
  SELECT 'entreprise', x.entreprise_id::text, d.id, 'Nouvelle demande de transport',
         d.depart || ' → ' || d.destination || ' · ' || d.categorie_marchandise
  FROM transport_demande_destinataires x WHERE x.demande_id = d.id;

  INSERT INTO transport_statut_historique (demande_id, statut, auteur, note)
  VALUES (d.id, 'en-attente', 'client', n || ' professionnel(s) contacté(s)');
  RETURN n;
END $$;

-- Coordonnées de l'entreprise retenue, visibles uniquement par le client de la demande.
CREATE OR REPLACE FUNCTION flotte_contact_entreprise(did uuid)
  RETURNS TABLE (nom text, telephone text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.nom, e.telephone FROM transport_demandes t JOIN flotte_entreprises e ON e.id = t.entreprise_id
  WHERE t.id = did AND t.client_id = sila_user_id()
$$;

-- Vrai si tous les professionnels destinataires ont refusé (la demande passe alors en « Refusée »).
CREATE OR REPLACE FUNCTION flotte_tous_refuse(did uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM transport_demande_destinataires WHERE demande_id = did)
     AND NOT EXISTS (SELECT 1 FROM transport_demande_destinataires WHERE demande_id = did AND decision <> 'refusee')
$$;

-- Notification du client lors d'un changement de statut côté pro.
CREATE OR REPLACE FUNCTION flotte_notifier_client(did uuid, titre text, texte text) RETURNS void
  LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO flotte_notifications (destinataire_type, destinataire_id, demande_id, titre, texte)
  SELECT 'client', t.client_id, t.id, titre, texte FROM transport_demandes t
  WHERE t.id = did
    AND EXISTS (SELECT 1 FROM transport_demande_destinataires x
                WHERE x.demande_id = did AND x.entreprise_id = flotte_mon_entreprise())
$$;
