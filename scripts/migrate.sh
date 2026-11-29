#!/usr/bin/env bash
# Applique les migrations SQL de db/migrations dans l'ordre, une seule fois chacune.
# Usage : DATABASE_URL=postgres://... pnpm db:migrate
set -euo pipefail

if [ -z "${DATABASE_URL:-}" ] && [ -f .env.local ]; then
  set -a; . ./.env.local; set +a
fi
: "${DATABASE_URL:?DATABASE_URL manquant (voir .env.example)}"

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -c \
  "CREATE TABLE IF NOT EXISTS schema_migrations (nom text PRIMARY KEY, applique_le timestamptz NOT NULL DEFAULT now());"

for fichier in db/migrations/*.sql; do
  nom=$(basename "$fichier")
  deja=$(psql "$DATABASE_URL" -tA -c "SELECT 1 FROM schema_migrations WHERE nom = '$nom'")
  if [ "$deja" = "1" ]; then
    echo "deja appliquee : $nom"
    continue
  fi
  echo "application : $nom"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q --single-transaction \
    -f "$fichier" \
    -c "INSERT INTO schema_migrations (nom) VALUES ('$nom');"
done
echo "migrations a jour"
