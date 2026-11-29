import 'server-only'
import { Pool } from 'pg'

// Pool PostgreSQL partagé par les modules serveur (comptes, admin, infos).
// Réutilisé entre les rechargements du serveur de développement.
const g = globalThis as unknown as { __silaPool?: Pool }

export const pool =
  g.__silaPool ??
  (g.__silaPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.PG_POOL_MAX ?? 5),
    ssl: /sslmode=disable|localhost|127\.0\.0\.1|@db:/.test(process.env.DATABASE_URL ?? '')
      ? undefined
      : { rejectUnauthorized: false },
  }))
