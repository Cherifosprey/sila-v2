-- Portail central SILA : comptes partenaires (Total Admin, agents), stations,
-- commandes Boutique par station et journal des connexions et modifications.
-- Le Super Admin n'est pas stocké ici : il est défini par ADMIN_USER / ADMIN_PASSWORD.
--
-- Les politiques RLS lisent le contexte posé par l'application dans chaque transaction :
--   app.portail_compte  identifiant interne du compte connecté
--   app.portail_role    super_admin | total_admin | agent | systeme (connexion, activation)
--   app.portail_station station de l'agent connecté
-- Pour qu'elles s'appliquent, l'application doit se connecter avec un rôle PostgreSQL
-- qui n'est pas propriétaire des tables.

CREATE SEQUENCE IF NOT EXISTS portail_seq_total;
CREATE SEQUENCE IF NOT EXISTS portail_seq_agent;
CREATE SEQUENCE IF NOT EXISTS portail_seq_station;

CREATE OR REPLACE FUNCTION portail_role() RETURNS text
  LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('app.portail_role', true), '') $$;
CREATE OR REPLACE FUNCTION portail_compte() RETURNS text
  LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('app.portail_compte', true), '') $$;
CREATE OR REPLACE FUNCTION portail_station() RETURNS text
  LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.portail_station', true), '') $$;

CREATE TABLE IF NOT EXISTS portail_stations (
  id        text PRIMARY KEY CHECK (id ~ '^ST-[0-9]{4,}$'),
  nom       text NOT NULL,
  quartier  text NOT NULL DEFAULT '',
  adresse   text NOT NULL DEFAULT '',
  osm_id    text UNIQUE,
  active    boolean NOT NULL DEFAULT true,
  essence   boolean NOT NULL DEFAULT false,
  gasoil    boolean NOT NULL DEFAULT false,
  maj_le    timestamptz,
  maj_par   text
);

CREATE TABLE IF NOT EXISTS portail_comptes (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identifiant        text NOT NULL UNIQUE CHECK (identifiant ~ '^(TA|AGT)-[0-9]{4,}$'),
  role               text NOT NULL CHECK (role IN ('total_admin', 'agent')),
  prenom             text NOT NULL,
  nom                text NOT NULL,
  telephone          text NOT NULL,
  email              text NOT NULL DEFAULT '',
  statut             text NOT NULL DEFAULT 'invite' CHECK (statut IN ('invite', 'actif', 'suspendu')),
  station_id         text REFERENCES portail_stations(id),
  mot_de_passe_hash  text,
  code_hash          text,
  code_expire        timestamptz,
  version            integer NOT NULL DEFAULT 1,
  cree_par           text NOT NULL,
  cree_le            timestamptz NOT NULL DEFAULT now(),
  maj_le             timestamptz NOT NULL DEFAULT now(),
  derniere_connexion timestamptz,
  CHECK ((role = 'agent') = (station_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS portail_comptes_station ON portail_comptes (station_id);

CREATE TABLE IF NOT EXISTS portail_commandes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  station_id  text NOT NULL REFERENCES portail_stations(id),
  reference   text NOT NULL UNIQUE,
  client      text NOT NULL,
  articles    text NOT NULL,
  montant_gnf bigint NOT NULL CHECK (montant_gnf >= 0),
  statut      text NOT NULL DEFAULT 'nouvelle'
              CHECK (statut IN ('nouvelle', 'en_preparation', 'prete', 'remise', 'annulee')),
  cree_le     timestamptz NOT NULL DEFAULT now(),
  maj_le      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS portail_commandes_station ON portail_commandes (station_id, cree_le DESC);

CREATE TABLE IF NOT EXISTS portail_journal (
  id         bigserial PRIMARY KEY,
  acteur_id  text NOT NULL,
  acteur     text NOT NULL,
  role       text NOT NULL,
  action     text NOT NULL,
  cible      text NOT NULL DEFAULT '',
  station_id text,
  cree_le    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS portail_journal_date ON portail_journal (cree_le DESC);
CREATE INDEX IF NOT EXISTS portail_journal_acteur ON portail_journal (acteur_id, cree_le DESC);

ALTER TABLE portail_stations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE portail_comptes   ENABLE ROW LEVEL SECURITY;
ALTER TABLE portail_commandes ENABLE ROW LEVEL SECURITY;
ALTER TABLE portail_journal   ENABLE ROW LEVEL SECURITY;

-- Stations : le Total Admin gère tout, le Super Admin lit, l'agent ne voit et ne modifie que la sienne.
DROP POLICY IF EXISTS stations_gestion ON portail_stations;
CREATE POLICY stations_gestion ON portail_stations FOR ALL
  USING (portail_role() IN ('total_admin', 'systeme')) WITH CHECK (portail_role() IN ('total_admin', 'systeme'));
DROP POLICY IF EXISTS stations_super_lecture ON portail_stations;
CREATE POLICY stations_super_lecture ON portail_stations FOR SELECT USING (portail_role() = 'super_admin');
DROP POLICY IF EXISTS stations_agent_lecture ON portail_stations;
CREATE POLICY stations_agent_lecture ON portail_stations FOR SELECT
  USING (portail_role() = 'agent' AND id = portail_station());
DROP POLICY IF EXISTS stations_agent_carburant ON portail_stations;
CREATE POLICY stations_agent_carburant ON portail_stations FOR UPDATE
  USING (portail_role() = 'agent' AND id = portail_station())
  WITH CHECK (portail_role() = 'agent' AND id = portail_station());

-- Comptes : le Super Admin gère les Total Admin, le Total Admin gère les agents,
-- chacun lit son propre compte. « systeme » sert à la connexion et à l'activation.
DROP POLICY IF EXISTS comptes_systeme ON portail_comptes;
CREATE POLICY comptes_systeme ON portail_comptes FOR ALL
  USING (portail_role() = 'systeme') WITH CHECK (portail_role() = 'systeme');
DROP POLICY IF EXISTS comptes_super ON portail_comptes;
CREATE POLICY comptes_super ON portail_comptes FOR ALL
  USING (portail_role() = 'super_admin' AND role = 'total_admin')
  WITH CHECK (portail_role() = 'super_admin' AND role = 'total_admin');
DROP POLICY IF EXISTS comptes_total ON portail_comptes;
CREATE POLICY comptes_total ON portail_comptes FOR ALL
  USING (portail_role() = 'total_admin' AND role = 'agent')
  WITH CHECK (portail_role() = 'total_admin' AND role = 'agent');
DROP POLICY IF EXISTS comptes_soi ON portail_comptes;
CREATE POLICY comptes_soi ON portail_comptes FOR SELECT USING (id::text = portail_compte());
DROP POLICY IF EXISTS comptes_soi_maj ON portail_comptes;
CREATE POLICY comptes_soi_maj ON portail_comptes FOR UPDATE
  USING (id::text = portail_compte()) WITH CHECK (id::text = portail_compte());

-- Commandes : l'agent ne voit que celles de sa station, le Total Admin toutes.
DROP POLICY IF EXISTS commandes_total ON portail_commandes;
CREATE POLICY commandes_total ON portail_commandes FOR ALL
  USING (portail_role() IN ('total_admin', 'systeme')) WITH CHECK (portail_role() IN ('total_admin', 'systeme'));
DROP POLICY IF EXISTS commandes_agent ON portail_commandes;
CREATE POLICY commandes_agent ON portail_commandes FOR ALL
  USING (portail_role() = 'agent' AND station_id = portail_station())
  WITH CHECK (portail_role() = 'agent' AND station_id = portail_station());

-- Journal : écriture par tout compte connecté ; lecture complète pour le Super Admin,
-- espace Total pour le Total Admin, ses propres opérations pour l'agent.
DROP POLICY IF EXISTS journal_ecriture ON portail_journal;
CREATE POLICY journal_ecriture ON portail_journal FOR INSERT WITH CHECK (portail_role() <> '');
DROP POLICY IF EXISTS journal_super ON portail_journal;
CREATE POLICY journal_super ON portail_journal FOR SELECT USING (portail_role() = 'super_admin');
DROP POLICY IF EXISTS journal_total ON portail_journal;
CREATE POLICY journal_total ON portail_journal FOR SELECT
  USING (portail_role() = 'total_admin' AND role IN ('total_admin', 'agent'));
DROP POLICY IF EXISTS journal_agent ON portail_journal;
CREATE POLICY journal_agent ON portail_journal FOR SELECT
  USING (portail_role() = 'agent' AND acteur_id = portail_compte());

-- Disponibilité publique des carburants pour l'application SILA : uniquement les
-- colonnes non sensibles des stations actives déjà mises à jour par un agent.
CREATE OR REPLACE FUNCTION portail_disponibilites()
  RETURNS TABLE (id text, nom text, quartier text, adresse text, osm_id text, active boolean,
                 essence boolean, gasoil boolean, maj_le timestamptz, maj_par text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT id, nom, quartier, adresse, osm_id, active, essence, gasoil, maj_le, NULL::text
    FROM portail_stations WHERE active AND maj_le IS NOT NULL
  $$;
