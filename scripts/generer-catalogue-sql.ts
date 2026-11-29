// Génère db/migrations/004_catalogue_seed.sql à partir de lib/flotte-catalogue.ts.
// Usage : pnpm db:seed-catalogue   (Node 22.18+ : exécution TypeScript native)
import { writeFileSync } from 'node:fs'
import { CATALOGUE_INITIAL, CATEGORIES_VEHICULE } from '../lib/flotte-catalogue.ts'

const q = (s: string) => `'${s.replace(/'/g, "''")}'`
const lignes: string[] = [
  '-- Généré par scripts/generer-catalogue-sql.ts. Idempotent : n’écrase pas les modifications faites dans l’admin.',
  'BEGIN;',
  "SELECT set_config('app.role', 'admin', true);",
  '',
  'INSERT INTO vehicule_categories (nom, ordre) VALUES',
  CATEGORIES_VEHICULE.map((c, i) => `  (${q(c)}, ${(i + 1) * 10})`).join(',\n') + '\nON CONFLICT (nom) DO NOTHING;',
  '',
  'INSERT INTO vehicule_marques (nom, prioritaire) VALUES',
  CATALOGUE_INITIAL.map((m) => `  (${q(m.nom)}, ${m.prioritaire})`).join(',\n') + '\nON CONFLICT (nom) DO NOTHING;',
  '',
]
for (const m of CATALOGUE_INITIAL) {
  lignes.push(
    `INSERT INTO vehicule_modeles (marque_id, nom) SELECT id, v.nom FROM vehicule_marques, (VALUES ${m.modeles
      .map((x) => `(${q(x)})`)
      .join(', ')}) AS v(nom) WHERE vehicule_marques.nom = ${q(m.nom)} ON CONFLICT (marque_id, nom) DO NOTHING;`,
  )
}
lignes.push('', 'COMMIT;', '')
writeFileSync(new URL('../db/migrations/004_catalogue_seed.sql', import.meta.url), lignes.join('\n'))
console.log(`${CATALOGUE_INITIAL.length} marques, ${CATALOGUE_INITIAL.reduce((n, m) => n + m.modeles.length, 0)} modèles`)
