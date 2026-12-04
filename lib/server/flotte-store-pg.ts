import 'server-only'
import { Pool, type PoolClient } from 'pg'
import { trierMarques } from '@/lib/flotte-catalogue'
import type { Abonnement, Demande, HistoriqueEntree, NotificationFlotte, StatutDemande, Vehicule } from '@/lib/flotte-types'
import { ErreurFlotte, messageClient, statutApresActionClient, statutApresActionPro } from './flotte-regles'
import type { FlotteStore } from './flotte-store'
import { envoyerPush } from './push'

const g = globalThis as unknown as { __silaPool?: Pool }
const pool = (g.__silaPool ??= new Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.PG_POOL_MAX ?? 5),
  ssl: /sslmode=disable|localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? '') ? undefined : { rejectUnauthorized: false },
}))

async function tx<T>(uid: string | null, admin: boolean, fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect()
  try {
    await c.query('BEGIN')
    await c.query("SELECT set_config('app.user_id', $1, true), set_config('app.role', $2, true)", [uid ?? '', admin ? 'admin' : ''])
    const r = await fn(c)
    await c.query('COMMIT')
    return r
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {})
    if (e && typeof e === 'object' && 'code' in e && (e as { code: string }).code === '23505')
      throw new ErreurFlotte('Cet élément existe déjà.', 409)
    throw e
  } finally {
    c.release()
  }
}

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : String(d))
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v))

const demande = (r: Row): Demande => ({
  id: r.id,
  nom: r.nom,
  telephone: r.telephone,
  description: r.description,
  categorieMarchandise: r.categorie_marchandise,
  typeVehicule: r.type_vehicule,
  quantite: r.quantite,
  poidsKg: num(r.poids_kg),
  depart: r.depart,
  destination: r.destination,
  zone: r.zone,
  dateSouhaitee: r.date_souhaitee instanceof Date ? r.date_souhaitee.toISOString().slice(0, 10) : String(r.date_souhaitee),
  infos: r.infos ?? '',
  statut: r.statut,
  tarifGnf: num(r.tarif_gnf),
  entrepriseNom: r.entreprise_nom ?? null,
  entrepriseTelephone: r.entreprise_telephone ?? null,
  decision: r.decision ?? undefined,
  createdAt: iso(r.created_at),
  updatedAt: iso(r.updated_at),
})
const demandePourPro = (r: Row, entrepriseId: string | number): Demande => {
  const d = demande(r)
  const visible = String(r.entreprise_id) === String(entrepriseId) && (d.statut === 'acceptee' || d.statut === 'terminee')
  return visible ? d : { ...d, telephone: '' }
}
const historique = (r: Row): HistoriqueEntree => ({
  statut: r.statut,
  auteur: r.auteur,
  tarifGnf: num(r.tarif_gnf),
  note: r.note,
  createdAt: iso(r.created_at),
})
const notification = (r: Row): NotificationFlotte => ({
  id: String(r.id),
  demandeId: r.demande_id,
  titre: r.titre,
  texte: r.texte,
  lu: r.lu,
  createdAt: iso(r.created_at),
})
const abonnement = (r: Row | undefined): Abonnement | null =>
  r ? { statut: r.statut, debut: iso(r.debut), fin: iso(r.fin), actif: r.statut === 'actif' && new Date(r.fin) > new Date() } : null

const SQL_DEMANDE_CLIENT = `SELECT t.*, c.nom AS entreprise_nom, c.telephone AS entreprise_telephone
  FROM transport_demandes t LEFT JOIN LATERAL flotte_contact_entreprise(t.id) c ON true`

async function exigerEntrepriseActive(c: PoolClient) {
  const { rows } = await c.query('SELECT flotte_mon_entreprise() AS id')
  const id = rows[0]?.id as string | null
  if (!id) throw new ErreurFlotte('Créez d’abord votre espace Flotte Pro.', 403)
  const ok = await c.query('SELECT flotte_abonnement_actif($1) AS ok', [id])
  if (!ok.rows[0].ok) throw new ErreurFlotte('Votre abonnement Flotte Pro n’est pas actif.', 403)
  return id
}

async function verifierModele(c: PoolClient, marqueId: number, modeleId: number) {
  const { rowCount } = await c.query('SELECT 1 FROM vehicule_modeles WHERE id = $1 AND marque_id = $2 AND actif', [modeleId, marqueId])
  if (!rowCount) throw new ErreurFlotte('Modèle invalide pour cette marque.')
}

export const postgresStore: FlotteStore = {
  mode: 'postgres',

  catalogue: (admin = false) =>
    tx(null, admin, async (c) => {
      const [cat, mar, mod] = await Promise.all([
        c.query('SELECT id, nom, actif FROM vehicule_categories ORDER BY ordre, nom'),
        c.query('SELECT id, nom, prioritaire, actif FROM vehicule_marques'),
        c.query('SELECT id, marque_id, nom, actif FROM vehicule_modeles ORDER BY nom'),
      ])
      const parMarque = new Map<number, { id: number; marqueId: number; nom: string; actif: boolean }[]>()
      for (const r of mod.rows) {
        const l = parMarque.get(r.marque_id) ?? []
        l.push({ id: r.id, marqueId: r.marque_id, nom: r.nom, actif: r.actif })
        parMarque.set(r.marque_id, l)
      }
      return {
        categories: cat.rows,
        marques: trierMarques(mar.rows.map((r) => ({ ...r, modeles: parMarque.get(r.id) ?? [] }))) as never,
      }
    }),

  creerDemande: (uid, d) =>
    tx(uid, false, async (c) => {
      const { rows } = await c.query(
        `INSERT INTO transport_demandes (client_id, nom, telephone, description, categorie_marchandise, type_vehicule,
           quantite, poids_kg, depart, destination, zone, date_souhaitee, infos)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
        [uid, d.nom, d.telephone, d.description, d.categorieMarchandise, d.typeVehicule, d.quantite, d.poidsKg, d.depart, d.destination, d.zone, d.dateSouhaitee, d.infos],
      )
      const id = rows[0].id as string
      if (d.entrepriseCible) {
        try {
          const r = await c.query('SELECT flotte_router_demande_vers($1, $2) AS n', [id, d.entrepriseCible])
          return { id, destinataires: r.rows[0].n }
        } catch (e) {
          const code = e && typeof e === 'object' && 'code' in e ? (e as { code: string }).code : ''
          if (code === 'P0002' || code === '22P02') throw new ErreurFlotte('Cette entreprise ne prend plus de demandes.', 404)
          throw e
        }
      }
      const r = await c.query('SELECT flotte_router_demande($1) AS n', [id])
      return { id, destinataires: r.rows[0].n }
    }),

  entreprisesPubliques: () =>
    tx(null, false, async (c) =>
      (await c.query('SELECT * FROM flotte_entreprises_publiques()')).rows.map((r) => ({
        id: r.id,
        nom: r.nom,
        telephone: r.telephone,
        ville: r.ville,
        description: r.description,
        zones: r.zones,
        marchandises: r.marchandises,
        categories: r.categories,
      })),
    ),

  mesDemandes: (uid) =>
    tx(uid, false, async (c) => (await c.query(`${SQL_DEMANDE_CLIENT} WHERE t.client_id = $1 ORDER BY t.created_at DESC`, [uid])).rows.map(demande)),

  maDemande: (uid, id) =>
    tx(uid, false, async (c) => {
      const { rows } = await c.query(`${SQL_DEMANDE_CLIENT} WHERE t.id = $1 AND t.client_id = $2`, [id, uid])
      if (!rows[0]) return null
      const h = await c.query('SELECT * FROM transport_statut_historique WHERE demande_id = $1 ORDER BY created_at', [id])
      return { demande: demande(rows[0]), historique: h.rows.map(historique) }
    }),

  actionClient: (uid, id, a) =>
    tx(uid, false, async (c) => {
      const { rows } = await c.query('SELECT statut, entreprise_id, nom, depart, destination FROM transport_demandes WHERE id = $1 AND client_id = $2 FOR UPDATE', [id, uid])
      if (!rows[0]) throw new ErreurFlotte('Demande introuvable.', 404)
      const statut = statutApresActionClient(rows[0].statut, a)
      await c.query('UPDATE transport_demandes SET statut = $2, updated_at = now() WHERE id = $1', [id, statut])
      await c.query("INSERT INTO transport_statut_historique (demande_id, statut, auteur, note) VALUES ($1, $2, 'client', $3)", [
        id,
        statut,
        a.action === 'accepter-offre' ? 'Offre acceptée par le client' : 'Offre refusée par le client',
      ])
    }),

  mesNotifications: (uid) =>
    tx(uid, false, async (c) =>
      (await c.query("SELECT * FROM flotte_notifications WHERE destinataire_type = 'client' AND destinataire_id = $1 ORDER BY created_at DESC LIMIT 50", [uid])).rows.map(notification),
    ),

  marquerLues: (uid, cote) =>
    tx(uid, false, async (c) => {
      await c.query(
        cote === 'client'
          ? "UPDATE flotte_notifications SET lu = true WHERE destinataire_type = 'client' AND destinataire_id = $1 AND NOT lu"
          : "UPDATE flotte_notifications SET lu = true WHERE destinataire_type = 'entreprise' AND destinataire_id = flotte_mon_entreprise()::text AND NOT lu AND $1::text IS NOT NULL",
        [uid],
      )
    }),

  espacePro: (uid) =>
    tx(uid, false, async (c) => {
      const e = (await c.query('SELECT * FROM flotte_entreprises WHERE proprietaire_id = $1', [uid])).rows[0]
      if (!e) return { entreprise: null, abonnement: null, demandes: [], vehicules: [], notifications: [] }
      const ab = abonnement((await c.query('SELECT * FROM flotte_abonnements WHERE entreprise_id = $1 ORDER BY fin DESC LIMIT 1', [e.id])).rows[0])
      const [d, v, n] = await Promise.all([
        ab?.actif
          ? c.query(
              `SELECT t.*, x.decision, e.nom AS entreprise_nom, e.telephone AS entreprise_telephone
               FROM transport_demandes t JOIN transport_demande_destinataires x ON x.demande_id = t.id AND x.entreprise_id = $1
               LEFT JOIN flotte_entreprises e ON e.id = t.entreprise_id ORDER BY t.created_at DESC`,
              [e.id],
            )
          : Promise.resolve({ rows: [] as Row[] }),
        c.query(
          `SELECT v.*, ma.nom AS marque, mo.nom AS modele FROM flotte_vehicules v
           JOIN vehicule_marques ma ON ma.id = v.marque_id JOIN vehicule_modeles mo ON mo.id = v.modele_id
           WHERE v.entreprise_id = $1 AND v.supprime_le IS NULL ORDER BY v.created_at DESC`,
          [e.id],
        ),
        c.query("SELECT * FROM flotte_notifications WHERE destinataire_type = 'entreprise' AND destinataire_id = $1 ORDER BY created_at DESC LIMIT 50", [String(e.id)]),
      ])
      return {
        entreprise: {
          id: e.id,
          nom: e.nom,
          nomCommercial: e.nom_commercial ?? null,
          telephone: e.telephone,
          email: e.email ?? '',
          ville: e.ville ?? '',
          description: e.description ?? '',
          zones: e.zones,
          marchandises: e.marchandises,
          categories: e.categories,
          secteur: e.secteur ?? null,
          adresse: e.adresse ?? null,
          pays: e.pays ?? null,
          lat: e.lat === null || e.lat === undefined ? null : Number(e.lat),
          lng: e.lng === null || e.lng === undefined ? null : Number(e.lng),
          whatsapp: e.whatsapp ?? null,
          siteWeb: e.site_web ?? null,
          responsableNom: e.responsable_nom ?? null,
          responsableFonction: e.responsable_fonction ?? null,
          responsableEmail: e.responsable_email ?? null,
          rccm: e.rccm ?? null,
          nif: e.nif ?? null,
          formeJuridique: e.forme_juridique ?? null,
          capacite: e.capacite ?? null,
          nombreVehicules: e.nombre_vehicules === null || e.nombre_vehicules === undefined ? null : Number(e.nombre_vehicules),
          disponibilites: e.disponibilites ?? null,
          statutVerification: e.statut_verification,
          motifStatut: e.motif_statut ?? null,
          verifieLe: e.verifie_le ? iso(e.verifie_le) : null,
        },
        abonnement: ab,
        demandes: d.rows.map((r) => demandePourPro(r, e.id)),
        vehicules: v.rows.map(
          (r): Vehicule => ({
            id: r.id,
            marqueId: r.marque_id,
            marque: r.marque,
            modeleId: r.modele_id,
            modele: r.modele,
            annee: r.annee,
            categorie: r.categorie,
            immatriculation: r.immatriculation,
            capaciteKg: r.capacite_kg,
            places: r.places,
            photoUrl: r.photo_url,
            disponible: r.disponible,
            infos: r.infos ?? '',
          }),
        ),
        notifications: n.rows.map(notification),
      }
    }),

  enregistrerEntreprise: (uid, e) =>
    tx(uid, false, async (c) => {
      await c.query(
        `INSERT INTO flotte_entreprises (proprietaire_id, nom, nom_commercial, telephone, email, ville, description, zones,
           marchandises, categories, secteur, adresse, pays, lat, lng, whatsapp, site_web, responsable_nom,
           responsable_fonction, responsable_email, rccm, nif, forme_juridique, capacite, nombre_vehicules, disponibilites)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26)
         ON CONFLICT (proprietaire_id) DO UPDATE SET
           nom = EXCLUDED.nom, nom_commercial = EXCLUDED.nom_commercial, telephone = EXCLUDED.telephone,
           email = EXCLUDED.email, ville = EXCLUDED.ville, description = EXCLUDED.description, zones = EXCLUDED.zones,
           marchandises = EXCLUDED.marchandises, categories = EXCLUDED.categories, secteur = EXCLUDED.secteur,
           adresse = EXCLUDED.adresse, pays = EXCLUDED.pays, lat = EXCLUDED.lat, lng = EXCLUDED.lng,
           whatsapp = EXCLUDED.whatsapp, site_web = EXCLUDED.site_web, responsable_nom = EXCLUDED.responsable_nom,
           responsable_fonction = EXCLUDED.responsable_fonction, responsable_email = EXCLUDED.responsable_email,
           rccm = EXCLUDED.rccm, nif = EXCLUDED.nif, forme_juridique = EXCLUDED.forme_juridique,
           capacite = EXCLUDED.capacite, nombre_vehicules = EXCLUDED.nombre_vehicules,
           disponibilites = EXCLUDED.disponibilites, updated_at = now()`,
        [
          uid, e.nom, e.nomCommercial || null, e.telephone, e.email || null, e.ville || null, e.description || null,
          e.zones, e.marchandises, e.categories, e.secteur || null, e.adresse || null, e.pays || null,
          e.lat, e.lng, e.whatsapp || null, e.siteWeb || null, e.responsableNom || null,
          e.responsableFonction || null, e.responsableEmail || null, e.rccm || null, e.nif || null,
          e.formeJuridique || null, e.capacite || null, e.nombreVehicules, e.disponibilites || null,
        ],
      )
      // Progression du dossier : le paiement ne vaut pas validation administrative.
      await c.query(
        `UPDATE flotte_entreprises e SET statut_verification = CASE
           WHEN e.statut_verification IN ('validee', 'refusee', 'suspendue', 'informations-demandees') THEN e.statut_verification
           WHEN coalesce(e.responsable_nom, '') <> '' AND coalesce(e.rccm, '') <> '' AND coalesce(e.nif, '') <> ''
                AND flotte_abonnement_actif(e.id) THEN 'en-attente-verification'
           WHEN coalesce(e.responsable_nom, '') <> '' AND coalesce(e.rccm, '') <> '' AND coalesce(e.nif, '') <> ''
                THEN 'en-attente-paiement'
           ELSE 'inscription-incomplete' END
         WHERE e.proprietaire_id = $1`,
        [uid],
      )
    }),

  // Appelé uniquement par le serveur (paiement confirmé ou essai autorisé) : passe en admin pour écrire l'abonnement.
  activerAbonnement: (uid, jours, reference) =>
    tx(uid, true, async (c) => {
      const e = (await c.query('SELECT id FROM flotte_entreprises WHERE proprietaire_id = $1', [uid])).rows[0]
      if (!e) throw new ErreurFlotte('Créez d’abord votre espace Flotte Pro.', 403)
      const fin = await c.query(
        "SELECT greatest(now(), coalesce(max(fin), now())) AS depuis FROM flotte_abonnements WHERE entreprise_id = $1 AND statut = 'actif'",
        [e.id],
      )
      await c.query("UPDATE flotte_abonnements SET statut = 'expire' WHERE entreprise_id = $1 AND statut = 'actif' AND fin <= now()", [e.id])
      await c.query(
        "INSERT INTO flotte_abonnements (entreprise_id, statut, debut, fin, reference_paiement) VALUES ($1, 'actif', now(), $2::timestamptz + make_interval(days => $3), $4)",
        [e.id, fin.rows[0].depuis, jours, reference],
      )
    }),

  demandePro: (uid, id) =>
    tx(uid, false, async (c) => {
      const eid = await exigerEntrepriseActive(c)
      const sel = () =>
        c.query(
          `SELECT t.*, x.decision, e.nom AS entreprise_nom, e.telephone AS entreprise_telephone FROM transport_demandes t
           JOIN transport_demande_destinataires x ON x.demande_id = t.id AND x.entreprise_id = $2
           LEFT JOIN flotte_entreprises e ON e.id = t.entreprise_id WHERE t.id = $1`,
          [id, eid],
        )
      let { rows } = await sel()
      if (!rows[0]) return null
      await c.query("UPDATE transport_demande_destinataires SET decision = 'vue' WHERE demande_id = $1 AND entreprise_id = $2 AND decision = 'nouvelle'", [id, eid])
      if (rows[0].statut === 'en-attente') {
        await appliquerActionPro(c, eid, id, { action: 'recue' })
        rows = (await sel()).rows
      }
      const h = await c.query('SELECT * FROM transport_statut_historique WHERE demande_id = $1 ORDER BY created_at', [id])
      return { demande: demandePourPro(rows[0], eid), historique: h.rows.map(historique) }
    }),

  actionPro: async (uid, id, a) => {
    // La notification est créée dans la transaction ; le push part après le
    // commit, en best-effort, pour ne jamais bloquer ni annuler l'action.
    const notif = await tx(uid, false, async (c) => {
      const eid = await exigerEntrepriseActive(c)
      await appliquerActionPro(c, eid, id, a)
      const { rows } = await c.query<{ destinataire_id: string; titre: string; texte: string }>(
        `SELECT destinataire_id, titre, texte FROM flotte_notifications
         WHERE demande_id = $1 AND destinataire_type = 'client' ORDER BY id DESC LIMIT 1`,
        [id],
      )
      return rows[0] ?? null
    })
    if (notif) {
      void envoyerPush(notif.destinataire_id, { titre: notif.titre, texte: notif.texte, url: '/flotte/demandes' })
    }
  },

  ajouterVehicule: (uid, v) =>
    tx(uid, false, async (c) => {
      const eid = await exigerEntrepriseActive(c)
      await verifierModele(c, v.marqueId, v.modeleId)
      const { rows } = await c.query(
        `INSERT INTO flotte_vehicules (entreprise_id, marque_id, modele_id, annee, categorie, immatriculation, capacite_kg, places, photo_url, disponible, infos)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
        [eid, v.marqueId, v.modeleId, v.annee, v.categorie, v.immatriculation, v.capaciteKg, v.places, v.photoUrl, v.disponible, v.infos || null],
      )
      return rows[0].id
    }),

  modifierVehicule: (uid, id, v) =>
    tx(uid, false, async (c) => {
      const eid = await exigerEntrepriseActive(c)
      await verifierModele(c, v.marqueId, v.modeleId)
      const r = await c.query(
        `UPDATE flotte_vehicules SET marque_id=$3, modele_id=$4, annee=$5, categorie=$6, immatriculation=$7, capacite_kg=$8,
           places=$9, photo_url=$10, disponible=$11, infos=$12, updated_at=now()
         WHERE id=$1 AND entreprise_id=$2 AND supprime_le IS NULL`,
        [id, eid, v.marqueId, v.modeleId, v.annee, v.categorie, v.immatriculation, v.capaciteKg, v.places, v.photoUrl, v.disponible, v.infos || null],
      )
      if (!r.rowCount) throw new ErreurFlotte('Véhicule introuvable.', 404)
    }),

  supprimerVehicule: (uid, id) =>
    tx(uid, false, async (c) => {
      const eid = await exigerEntrepriseActive(c)
      const r = await c.query('UPDATE flotte_vehicules SET supprime_le = now() WHERE id = $1 AND entreprise_id = $2 AND supprime_le IS NULL', [id, eid])
      if (!r.rowCount) throw new ErreurFlotte('Véhicule introuvable.', 404)
    }),

  adminCatalogue: (op) =>
    tx(null, true, async (c) => {
      const nom = 'nom' in op && op.nom !== undefined ? op.nom.trim() : undefined
      if (nom !== undefined && (nom.length < 1 || nom.length > 80)) throw new ErreurFlotte('Nom invalide.')
      const maj = async (table: string, id: number, champs: Record<string, unknown>) => {
        const cles = Object.keys(champs).filter((k) => champs[k] !== undefined)
        if (!cles.length) return
        const r = await c.query(
          `UPDATE ${table} SET ${cles.map((k, i) => `${k} = $${i + 2}`).join(', ')} WHERE id = $1`,
          [id, ...cles.map((k) => champs[k])],
        )
        if (!r.rowCount) throw new ErreurFlotte('Élément introuvable.', 404)
      }
      switch (op.type) {
        case 'marque':
          await c.query('INSERT INTO vehicule_marques (nom, prioritaire) VALUES ($1, $2)', [nom, !!op.prioritaire])
          return
        case 'marque-maj':
          return maj('vehicule_marques', op.id, { nom, prioritaire: op.prioritaire, actif: op.actif })
        case 'modele':
          await c.query('INSERT INTO vehicule_modeles (marque_id, nom) VALUES ($1, $2)', [op.marqueId, nom])
          return
        case 'modele-maj':
          return maj('vehicule_modeles', op.id, { nom, actif: op.actif })
        case 'categorie':
          await c.query('INSERT INTO vehicule_categories (nom, ordre) VALUES ($1, 1000)', [nom])
          return
        case 'categorie-maj':
          return maj('vehicule_categories', op.id, { nom, actif: op.actif })
      }
    }),

  adminVueEnsemble: () =>
    tx(null, true, async (c) => {
      const e = await c.query(
        `SELECT e.*, (SELECT count(*) FROM flotte_vehicules v WHERE v.entreprise_id = e.id AND v.supprime_le IS NULL)::int AS nb,
           a.statut AS a_statut, a.debut AS a_debut, a.fin AS a_fin
         FROM flotte_entreprises e LEFT JOIN LATERAL (SELECT * FROM flotte_abonnements WHERE entreprise_id = e.id ORDER BY fin DESC LIMIT 1) a ON true
         ORDER BY e.created_at DESC`,
      )
      const d = await c.query('SELECT count(*)::int AS n FROM transport_demandes')
      return {
        entreprises: e.rows.map((r) => ({
          id: r.id,
          nom: r.nom,
          telephone: r.telephone,
          email: r.email ?? '',
          ville: r.ville ?? '',
          description: r.description ?? '',
          zones: r.zones,
          marchandises: r.marchandises,
          categories: r.categories,
          vehicules: r.nb,
          abonnement: r.a_statut ? abonnement({ statut: r.a_statut, debut: r.a_debut, fin: r.a_fin }) : null,
        })),
        demandes: d.rows[0].n,
      }
    }),
}

async function appliquerActionPro(c: PoolClient, eid: string, id: string, a: Parameters<FlotteStore['actionPro']>[2]) {
  const { rows } = await c.query('SELECT statut, entreprise_id, tarif_gnf FROM transport_demandes WHERE id = $1 FOR UPDATE', [id])
  if (!rows[0]) throw new ErreurFlotte('Demande introuvable.', 404)
  const actuel = rows[0].statut as StatutDemande
  const cible = statutApresActionPro(actuel, a, rows[0].entreprise_id === eid)
  if (cible === actuel && a.action === 'recue') return
  let statut: StatutDemande = actuel
  if (cible === 'refus-individuel' || a.action === 'refuser') {
    await c.query("UPDATE transport_demande_destinataires SET decision = 'refusee' WHERE demande_id = $1 AND entreprise_id = $2", [id, eid])
    const tous = (await c.query('SELECT flotte_tous_refuse($1) AS ok', [id])).rows[0].ok
    if (cible === 'refus-individuel' && !tous) return
    statut = 'refusee'
    await c.query('UPDATE transport_demandes SET statut = $2, updated_at = now() WHERE id = $1', [id, statut])
  } else {
    statut = cible
    await c.query(
      `UPDATE transport_demandes SET statut = $2, updated_at = now(),
         tarif_gnf = CASE WHEN $3::bigint IS NULL THEN tarif_gnf ELSE $3::bigint END,
         entreprise_id = CASE WHEN $4 THEN $5::uuid ELSE entreprise_id END
       WHERE id = $1`,
      [id, statut, a.action === 'offre' ? a.tarifGnf : null, a.action === 'offre' || a.action === 'accepter', eid],
    )
  }
  const tarif = a.action === 'offre' ? a.tarifGnf : null
  await c.query(
    "INSERT INTO transport_statut_historique (demande_id, statut, auteur, entreprise_id, tarif_gnf, note) VALUES ($1, $2, 'pro', $3, $4, $5)",
    [id, statut, eid, tarif, 'note' in a && a.note ? a.note.slice(0, 500) : null],
  )
  const d = (await c.query('SELECT depart, destination, tarif_gnf FROM transport_demandes WHERE id = $1', [id])).rows[0]
  await c.query('SELECT flotte_notifier_client($1, $2, $3)', [id, `Demande ${d.depart} → ${d.destination}`, messageClient(statut, num(d.tarif_gnf))])
}
