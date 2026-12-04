-- Mémorise la première vérification d'un code SMS.
--
-- La connexion se fait en deux appels : le code est vérifié une première fois,
-- puis le mot de passe est envoyé. Sakitoo n'accepte un code qu'une seule fois ;
-- sans cette colonne, le second appel échouait avec « Code incorrect ou expiré »
-- pour tous les comptes protégés par un mot de passe.
--
-- Le code reste à usage unique : il est marqué `utilise` après la connexion
-- réussie, et seule sa première vérification (dans sa fenêtre de validité) est
-- mémorisée.

BEGIN;

ALTER TABLE codes_sms ADD COLUMN IF NOT EXISTS verifie_le timestamptz;

COMMIT;
