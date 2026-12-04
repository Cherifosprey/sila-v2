import 'server-only'
import { createSign } from 'node:crypto'
import http2 from 'node:http2'
import { pool } from './db'

// Envoi des notifications push aux appareils enregistrés (table appareils_push).
//
// Firebase Cloud Messaging (Android) et APNs (iOS) sont activés uniquement
// lorsque leurs identifiants serveur sont présents. Sans identifiants, l'envoi
// est ignoré proprement : aucune notification n'est inventée, aucune erreur ne
// remonte à l'appelant. Les jetons définitivement invalides sont supprimés.

export type MessagePush = { titre: string; texte: string; url?: string }

type Appareil = { jeton: string; plateforme: 'android' | 'ios' }

const b64url = (valeur: Buffer | string) =>
  Buffer.from(valeur).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

// ——— Firebase Cloud Messaging (HTTP v1) ———

type CompteService = { client_email: string; private_key: string; project_id: string }

let cacheFcm: { jeton: string; expire: number } | null = null

function compteService(): CompteService | null {
  const brut = process.env.FCM_SERVICE_ACCOUNT_JSON
  if (!brut) return null
  try {
    const texte = brut.trim().startsWith('{') ? brut : Buffer.from(brut, 'base64').toString('utf8')
    const c = JSON.parse(texte) as CompteService
    return c.client_email && c.private_key && c.project_id ? c : null
  } catch {
    return null
  }
}

async function jetonFcm(): Promise<{ jeton: string; projet: string } | null> {
  const compte = compteService()
  if (!compte) return null
  if (cacheFcm && cacheFcm.expire > Date.now() + 60_000) {
    return { jeton: cacheFcm.jeton, projet: compte.project_id }
  }
  const maintenant = Math.floor(Date.now() / 1000)
  const entete = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const charge = b64url(
    JSON.stringify({
      iss: compte.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: maintenant,
      exp: maintenant + 3600,
    }),
  )
  const signature = b64url(createSign('RSA-SHA256').update(`${entete}.${charge}`).sign(compte.private_key))
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${entete}.${charge}.${signature}`,
    }),
  })
  if (!r.ok) return null
  const d = (await r.json()) as { access_token?: string; expires_in?: number }
  if (!d.access_token) return null
  cacheFcm = { jeton: d.access_token, expire: Date.now() + (d.expires_in ?? 3600) * 1000 }
  return { jeton: d.access_token, projet: compte.project_id }
}

async function envoyerFcm(appareils: Appareil[], message: MessagePush) {
  const auth = await jetonFcm()
  if (!auth) return { envoyes: 0, invalides: [] as string[], configure: false }
  const invalides: string[] = []
  let envoyes = 0
  for (const appareil of appareils) {
    const r = await fetch(`https://fcm.googleapis.com/v1/projects/${auth.projet}/messages:send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${auth.jeton}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: {
          token: appareil.jeton,
          notification: { title: message.titre, body: message.texte },
          data: message.url ? { url: message.url } : undefined,
          android: { priority: 'high' },
        },
      }),
    })
    if (r.ok) {
      envoyes += 1
      continue
    }
    const d = (await r.json().catch(() => ({}))) as { error?: { status?: string; details?: { errorCode?: string }[] } }
    const code = d.error?.details?.find((x) => x.errorCode)?.errorCode
    if (r.status === 404 || code === 'UNREGISTERED' || code === 'INVALID_ARGUMENT') invalides.push(appareil.jeton)
  }
  return { envoyes, invalides, configure: true }
}

// ——— APNs (HTTP/2, jeton .p8) ———

let cacheApns: { jeton: string; expire: number } | null = null

function identifiantsApns() {
  const cle = process.env.APNS_KEY_P8
  const keyId = process.env.APNS_KEY_ID
  const teamId = process.env.APNS_TEAM_ID
  const sujet = process.env.APNS_TOPIC || 'gn.sila.app'
  if (!cle || !keyId || !teamId) return null
  return { cle: cle.replace(/\\n/g, '\n'), keyId, teamId, sujet }
}

function jetonApns(): string | null {
  const ids = identifiantsApns()
  if (!ids) return null
  if (cacheApns && cacheApns.expire > Date.now() + 60_000) return cacheApns.jeton
  const entete = b64url(JSON.stringify({ alg: 'ES256', kid: ids.keyId }))
  const charge = b64url(JSON.stringify({ iss: ids.teamId, iat: Math.floor(Date.now() / 1000) }))
  const signature = b64url(
    createSign('SHA256').update(`${entete}.${charge}`).sign({ key: ids.cle, dsaEncoding: 'ieee-p1363' }),
  )
  const jeton = `${entete}.${charge}.${signature}`
  cacheApns = { jeton, expire: Date.now() + 50 * 60 * 1000 }
  return jeton
}

function envoiApns(jeton: string, appareil: Appareil, message: MessagePush): Promise<number> {
  const ids = identifiantsApns()
  if (!ids) return Promise.resolve(0)
  const hote = process.env.APNS_ENV === 'sandbox' ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com'
  const charge = JSON.stringify({
    aps: { alert: { title: message.titre, body: message.texte }, sound: 'default' },
    ...(message.url ? { url: message.url } : {}),
  })

  return new Promise((resolve) => {
    const client = http2.connect(hote)
    const terminer = (statut: number) => {
      try {
        client.close()
      } catch {}
      resolve(statut)
    }
    client.on('error', () => terminer(0))
    const req = client.request({
      ':method': 'POST',
      ':path': `/3/device/${appareil.jeton}`,
      authorization: `bearer ${jeton}`,
      'apns-topic': ids.sujet,
      'apns-push-type': 'alert',
      'apns-priority': '10',
      'content-type': 'application/json',
    })
    let statut = 0
    req.on('response', (entetes) => {
      statut = Number(entetes[':status'] ?? 0)
    })
    req.on('error', () => terminer(0))
    req.setTimeout(10_000, () => {
      req.close()
      terminer(0)
    })
    req.on('end', () => terminer(statut))
    req.end(charge)
  })
}

async function envoyerApns(appareils: Appareil[], message: MessagePush) {
  const jeton = jetonApns()
  if (!jeton) return { envoyes: 0, invalides: [] as string[], configure: false }
  const invalides: string[] = []
  let envoyes = 0
  for (const appareil of appareils) {
    const statut = await envoiApns(jeton, appareil, message)
    if (statut === 200) envoyes += 1
    else if (statut === 410 || statut === 400) invalides.push(appareil.jeton)
  }
  return { envoyes, invalides, configure: true }
}

// ——— API publique ———

export async function jetonsUtilisateur(utilisateurId: string): Promise<Appareil[]> {
  const { rows } = await pool.query<Appareil>(
    `SELECT jeton, plateforme FROM appareils_push WHERE utilisateur_id = $1`,
    [utilisateurId],
  )
  return rows
}

export async function supprimerJetons(jetons: string[]) {
  if (!jetons.length) return
  await pool.query(`DELETE FROM appareils_push WHERE jeton = ANY($1::text[])`, [jetons]).catch(() => {})
}

/** Envoi best-effort : ne lève jamais, ne bloque jamais l'appelant. */
export async function envoyerPush(utilisateurId: string, message: MessagePush) {
  try {
    const appareils = await jetonsUtilisateur(utilisateurId)
    if (!appareils.length) return { envoyes: 0, configure: false }
    const android = appareils.filter((a) => a.plateforme === 'android')
    const ios = appareils.filter((a) => a.plateforme === 'ios')
    const [fcm, apns] = await Promise.all([envoyerFcm(android, message), envoyerApns(ios, message)])
    await supprimerJetons([...fcm.invalides, ...apns.invalides])
    return {
      envoyes: fcm.envoyes + apns.envoyes,
      configure: fcm.configure || apns.configure,
    }
  } catch {
    return { envoyes: 0, configure: false }
  }
}
