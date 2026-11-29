-- Le client choisit lui-même l'entreprise de transport à qui il envoie sa demande.

-- Annuaire public : seules les entreprises avec un abonnement Flotte Pro actif,
-- et seulement leurs informations de vitrine (pas de propriétaire ni d'e-mail).
CREATE OR REPLACE FUNCTION flotte_entreprises_publiques()
  RETURNS TABLE (id uuid, nom text, telephone text, ville text, description text,
                 zones text[], marchandises text[], categories text[])
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.id, e.nom, e.telephone, coalesce(e.ville, ''), coalesce(e.description, ''),
         e.zones, e.marchandises, e.categories
  FROM flotte_entreprises e
  WHERE flotte_abonnement_actif(e.id)
  ORDER BY e.nom
$$;

-- Envoie la demande à une seule entreprise choisie par le client.
CREATE OR REPLACE FUNCTION flotte_router_demande_vers(did uuid, eid uuid) RETURNS int
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d transport_demandes; nom_e text;
BEGIN
  SELECT * INTO d FROM transport_demandes WHERE id = did AND client_id = sila_user_id();
  IF NOT FOUND THEN RAISE EXCEPTION 'demande introuvable'; END IF;

  SELECT e.nom INTO nom_e FROM flotte_entreprises e WHERE e.id = eid AND flotte_abonnement_actif(e.id);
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
