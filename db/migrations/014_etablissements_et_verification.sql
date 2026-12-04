-- SILA · Établissements réels de proximité + vérification des entreprises Flotte Pro.
-- PostgreSQL 14+. Idempotent : peut être rejoué sans erreur.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------- Établissements
-- Catalogue public d'établissements réellement présents à Conakry et dans le
-- Grand Conakry. Chaque fiche porte sa source et sa date de vérification.
-- Une fiche « reference » est un annuaire : elle ne reçoit aucune demande
-- numérique. Une fiche « partenaire » correspond à une entreprise inscrite.
CREATE TABLE IF NOT EXISTS etablissements (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  osm_type    text CHECK (osm_type IN ('node', 'way', 'relation')),
  osm_id      bigint,
  nom         text NOT NULL CHECK (length(trim(nom)) BETWEEN 2 AND 160),
  categorie   text NOT NULL,
  description text,
  adresse     text,
  quartier    text,
  commune     text,
  lat         double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng         double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  telephone   text,
  whatsapp    text,
  site_web    text,
  horaires    text,
  services    text[] NOT NULL DEFAULT '{}',
  photo_url   text,
  photo_credit text,
  source      text NOT NULL DEFAULT 'OpenStreetMap',
  source_url  text,
  verifie_le  date,
  statut      text NOT NULL DEFAULT 'reference' CHECK (statut IN ('reference', 'partenaire')),
  inscrit     boolean NOT NULL DEFAULT false,
  publie      boolean NOT NULL DEFAULT true,
  cree_le     timestamptz NOT NULL DEFAULT now(),
  maj_le      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (osm_type, osm_id)
);
CREATE INDEX IF NOT EXISTS etablissements_categorie_idx ON etablissements (categorie) WHERE publie;
CREATE INDEX IF NOT EXISTS etablissements_nom_idx ON etablissements (lower(nom));

ALTER TABLE etablissements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS lecture_publique ON etablissements;
CREATE POLICY lecture_publique ON etablissements FOR SELECT USING (publie);
DROP POLICY IF EXISTS admin_tout ON etablissements;
CREATE POLICY admin_tout ON etablissements FOR ALL USING (sila_est_admin()) WITH CHECK (sila_est_admin());

-- ---------------------------------------------------------------- Dossier entreprise
ALTER TABLE flotte_entreprises
  ADD COLUMN IF NOT EXISTS nom_commercial        text,
  ADD COLUMN IF NOT EXISTS logo_url              text,
  ADD COLUMN IF NOT EXISTS secteur               text,
  ADD COLUMN IF NOT EXISTS adresse               text,
  ADD COLUMN IF NOT EXISTS pays                  text DEFAULT 'Guinée',
  ADD COLUMN IF NOT EXISTS lat                   double precision,
  ADD COLUMN IF NOT EXISTS lng                   double precision,
  ADD COLUMN IF NOT EXISTS whatsapp              text,
  ADD COLUMN IF NOT EXISTS site_web              text,
  ADD COLUMN IF NOT EXISTS responsable_nom       text,
  ADD COLUMN IF NOT EXISTS responsable_fonction  text,
  ADD COLUMN IF NOT EXISTS responsable_email     text,
  ADD COLUMN IF NOT EXISTS rccm                  text,
  ADD COLUMN IF NOT EXISTS nif                   text,
  ADD COLUMN IF NOT EXISTS forme_juridique       text,
  ADD COLUMN IF NOT EXISTS capacite              text,
  ADD COLUMN IF NOT EXISTS nombre_vehicules      int CHECK (nombre_vehicules >= 0),
  ADD COLUMN IF NOT EXISTS disponibilites        text,
  ADD COLUMN IF NOT EXISTS statut_verification   text NOT NULL DEFAULT 'inscription-incomplete'
    CHECK (statut_verification IN ('inscription-incomplete', 'en-attente-paiement', 'en-attente-verification',
                                   'informations-demandees', 'validee', 'refusee', 'suspendue')),
  ADD COLUMN IF NOT EXISTS motif_statut          text,
  ADD COLUMN IF NOT EXISTS verifie_le            timestamptz;

CREATE INDEX IF NOT EXISTS flotte_entreprises_statut_idx ON flotte_entreprises (statut_verification);

-- Pièces administratives déposées. Le fichier lui-même n'est jamais stocké ici :
-- seule sa référence et son état de vérification le sont. Un stockage privé
-- (objet chiffré) doit être branché avant d'accepter des scans.
CREATE TABLE IF NOT EXISTS flotte_documents (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entreprise_id uuid NOT NULL REFERENCES flotte_entreprises(id) ON DELETE CASCADE,
  type          text NOT NULL CHECK (type IN ('rccm', 'fiscal', 'autre')),
  reference     text,
  nom_fichier   text,
  url           text,
  statut        text NOT NULL DEFAULT 'fourni' CHECK (statut IN ('fourni', 'valide', 'refuse')),
  motif         text,
  depose_le     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS flotte_documents_entreprise_idx ON flotte_documents (entreprise_id, depose_le DESC);

ALTER TABLE flotte_documents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS proprietaire ON flotte_documents;
CREATE POLICY proprietaire ON flotte_documents FOR ALL
  USING (entreprise_id = flotte_mon_entreprise()) WITH CHECK (entreprise_id = flotte_mon_entreprise());
DROP POLICY IF EXISTS admin_tout ON flotte_documents;
CREATE POLICY admin_tout ON flotte_documents FOR ALL USING (sila_est_admin()) WITH CHECK (sila_est_admin());

-- ---------------------------------------------------------------- Annuaire public
-- Seules les entreprises validées par l'administration ET dont l'abonnement est
-- actif reçoivent des demandes. Une entreprise référencée (non inscrite) n'est
-- jamais listée ici : ses coordonnées vivent dans la table etablissements.
DROP FUNCTION IF EXISTS flotte_entreprises_publiques();
CREATE FUNCTION flotte_entreprises_publiques()
  RETURNS TABLE (id uuid, nom text, telephone text, ville text, description text,
                 zones text[], marchandises text[], categories text[], whatsapp text, site_web text,
                 verifie_le timestamptz)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.id, e.nom, e.telephone, coalesce(e.ville, ''), coalesce(e.description, ''),
         e.zones, e.marchandises, e.categories, e.whatsapp, e.site_web, e.verifie_le
  FROM flotte_entreprises e
  WHERE e.statut_verification = 'validee'
    AND flotte_abonnement_actif(e.id)
  ORDER BY e.nom
$$;

-- Routage automatique : uniquement vers des entreprises validées.
CREATE OR REPLACE FUNCTION flotte_router_demande(did uuid) RETURNS int
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d transport_demandes; n int;
BEGIN
  SELECT * INTO d FROM transport_demandes WHERE id = did AND client_id = sila_user_id();
  IF NOT FOUND THEN RAISE EXCEPTION 'demande introuvable'; END IF;

  INSERT INTO transport_demande_destinataires (demande_id, entreprise_id)
  SELECT d.id, e.id FROM flotte_entreprises e
  WHERE flotte_abonnement_actif(e.id)
    AND e.statut_verification = 'validee'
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

CREATE OR REPLACE FUNCTION flotte_router_demande_vers(did uuid, eid uuid) RETURNS int
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d transport_demandes; nom_e text;
BEGIN
  SELECT * INTO d FROM transport_demandes WHERE id = did AND client_id = sila_user_id();
  IF NOT FOUND THEN RAISE EXCEPTION 'demande introuvable'; END IF;

  SELECT e.nom INTO nom_e FROM flotte_entreprises e
  WHERE e.id = eid AND e.statut_verification = 'validee' AND flotte_abonnement_actif(e.id);
  IF NOT FOUND THEN RAISE EXCEPTION 'entreprise indisponible' USING ERRCODE = 'P0002'; END IF;

  INSERT INTO transport_demande_destinataires (demande_id, entreprise_id) VALUES (d.id, eid)
  ON CONFLICT DO NOTHING;

  INSERT INTO flotte_notifications (destinataire_type, destinataire_id, demande_id, titre, texte)
  VALUES ('entreprise', eid::text, d.id, 'Nouvelle demande de transport',
          d.depart || ' → ' || d.destination || ' · ' || d.categorie_marchandise);

  INSERT INTO transport_statut_historique (demande_id, statut, auteur, note)
  VALUES (d.id, 'en-attente', 'client', 'Demande envoyée à ' || nom_e);
  RETURN 1;
END $$;

-- ---------------------------------------------------------------- Abonnement Flotte Pro
-- Appelée par le serveur après un paiement Chap Chap Pay confirmé (offre « pro »).
CREATE OR REPLACE FUNCTION flotte_activer_abonnement(uid text, jours int, ref text) RETURNS void
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE eid uuid; depuis timestamptz;
BEGIN
  SELECT id INTO eid FROM flotte_entreprises WHERE proprietaire_id = uid;
  IF eid IS NULL THEN RETURN; END IF;
  SELECT greatest(now(), coalesce(max(fin), now())) INTO depuis
    FROM flotte_abonnements WHERE entreprise_id = eid AND statut = 'actif';
  UPDATE flotte_abonnements SET statut = 'expire'
    WHERE entreprise_id = eid AND statut = 'actif' AND fin <= now();
  INSERT INTO flotte_abonnements (entreprise_id, statut, debut, fin, reference_paiement)
    VALUES (eid, 'actif', now(), depuis + make_interval(days => jours), ref);
  UPDATE flotte_entreprises SET statut_verification = 'en-attente-verification', updated_at = now()
    WHERE id = eid AND statut_verification = 'en-attente-paiement';
END $$;

-- ---------------------------------------------------------------- Administration
-- Bascule le statut de vérification d'une entreprise. Réservé à l'administration.
CREATE OR REPLACE FUNCTION flotte_admin_statut(eid uuid, nouveau text, motif text) RETURNS void
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT sila_est_admin() THEN RAISE EXCEPTION 'action réservée à l’administration'; END IF;
  IF nouveau NOT IN ('inscription-incomplete', 'en-attente-paiement', 'en-attente-verification',
                     'informations-demandees', 'validee', 'refusee', 'suspendue') THEN
    RAISE EXCEPTION 'statut invalide';
  END IF;
  UPDATE flotte_entreprises
     SET statut_verification = nouveau,
         motif_statut = nullif(trim(motif), ''),
         verifie_le = CASE WHEN nouveau IN ('validee', 'refusee', 'suspendue') THEN now() ELSE verifie_le END,
         updated_at = now()
   WHERE id = eid;
  INSERT INTO evenements (utilisateur_id, action, detail)
  SELECT proprietaire_id::uuid, 'Flotte Pro', 'Statut de vérification : ' || nouveau
  FROM flotte_entreprises WHERE id = eid AND proprietaire_id ~ '^[0-9a-f-]{36}$';
END $$;
