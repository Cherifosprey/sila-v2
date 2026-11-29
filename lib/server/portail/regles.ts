import 'server-only'
import { randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual, createHash } from 'node:crypto'

export class ErreurPortail extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message)
  }
}

function scrypt(secret: string, sel: Buffer, longueur: number) {
  return new Promise<Buffer>((ok, ko) =>
    scryptCb(secret.normalize('NFKC'), sel, longueur, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? ko(e) : ok(k))),
  )
}

export async function hacher(secret: string) {
  const sel = randomBytes(16)
  const h = await scrypt(secret, sel, 64)
  return `scrypt$${sel.toString('base64url')}$${h.toString('base64url')}`
}

export async function verifierHash(secret: string, stocke: string | null) {
  const [algo, sel, h] = (stocke ?? '').split('$')
  if (algo !== 'scrypt' || !sel || !h) {
    await scrypt(secret, Buffer.alloc(16), 64)
    return false
  }
  const attendu = Buffer.from(h, 'base64url')
  const calcule = await scrypt(secret, Buffer.from(sel, 'base64url'), attendu.length)
  return timingSafeEqual(attendu, calcule)
}

export function egalConstant(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const DUREE_CODE_MS = 72 * 3600 * 1000

/** Code d'activation ou de récupération, montré une seule fois, stocké haché. */
export function genererCode() {
  let c = ''
  for (let i = 0; i < 10; i++) c += ALPHABET[randomInt(ALPHABET.length)]
  return `${c.slice(0, 5)}-${c.slice(5)}`
}

export const normaliserCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '')

export function texte(v: unknown, champ: string, max = 80, requis = true) {
  const s = typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : ''
  if (requis && !s) throw new ErreurPortail(`${champ} est obligatoire.`)
  if (s.length > max) throw new ErreurPortail(`${champ} est trop long (${max} caractères maximum).`)
  return s
}

export function telephone(v: unknown) {
  const s = texte(v, 'Le numéro de téléphone', 24)
  if (!/^\+?[0-9 ]{8,20}$/.test(s)) throw new ErreurPortail('Numéro de téléphone invalide.')
  return s
}

export function email(v: unknown, requis = false) {
  const s = texte(v, 'L’adresse e-mail', 120, requis).toLowerCase()
  if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new ErreurPortail('Adresse e-mail invalide.')
  return s
}

export function motDePasse(v: unknown) {
  const s = typeof v === 'string' ? v : ''
  if (s.length < 10) throw new ErreurPortail('Le mot de passe doit contenir au moins 10 caractères.')
  if (s.length > 128) throw new ErreurPortail('Le mot de passe est trop long.')
  if (!/[A-Za-z]/.test(s) || !/[0-9]/.test(s))
    throw new ErreurPortail('Le mot de passe doit contenir au moins une lettre et un chiffre.')
  return s
}

// Limitation des tentatives de connexion et d'activation (par processus serveur).
const g = globalThis as unknown as { __silaEssais?: Map<string, { n: number; jusqua: number }> }
const essais = (g.__silaEssais ??= new Map())
const MAX_ESSAIS = 5
const BLOCAGE_MS = 15 * 60 * 1000

export function verifierLimite(cle: string) {
  const e = essais.get(cle)
  if (e && e.jusqua > Date.now() && e.n >= MAX_ESSAIS)
    throw new ErreurPortail('Trop de tentatives. Réessayez dans 15 minutes.', 429)
}

export function noterEchec(cle: string) {
  const e = essais.get(cle)
  const actif = e && e.jusqua > Date.now()
  essais.set(cle, { n: actif ? e.n + 1 : 1, jusqua: Date.now() + BLOCAGE_MS })
}

export const effacerEchecs = (cle: string) => essais.delete(cle)
