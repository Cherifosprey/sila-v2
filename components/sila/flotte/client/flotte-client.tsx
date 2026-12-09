'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { Bell, Briefcase, Inbox, Package, Send, Truck } from 'lucide-react'
import { EmptyState, PageHeader, PrimaryButton } from '@/components/sila/primitives'
import { useSila } from '@/components/sila/sila-provider'
import { Chargement, Field, inputClass } from '@/components/sila/flotte/flotte-parts'
import { Badge, Erreur } from '@/components/sila/flotte/flotte-ui'
import { appel, fetcher } from '@/lib/flotte-fetch'
import { CATEGORIES_MARCHANDISE, ZONES_FLOTTE, ilYa, type Catalogue, type Demande, type EntreprisePublique, type NotificationFlotte } from '@/lib/flotte-types'
import { ListeEntreprises } from '@/components/sila/flotte/client/entreprises'
import { cn } from '@/lib/utils'

type Onglet = 'nouvelle' | 'demandes'
type MesDemandes = { demandes: Demande[]; notifications: NotificationFlotte[] }

export function FlotteClient({ ongletInitial = 'nouvelle' }: { ongletInitial?: Onglet }) {
  const [onglet, setOnglet] = useState<Onglet>(ongletInitial)
  const { data, mutate } = useSWR<MesDemandes>('/api/flotte/demandes', fetcher, { refreshInterval: 20_000 })
  const nonLues = data?.notifications.filter((n) => !n.lu).length ?? 0

  return (
    <main className="flex flex-col gap-4 pb-32">
      <PageHeader
        title="Flotte"
        subtitle="Faites transporter vos marchandises"
        back="/services"
        icon={<Truck className="size-5" aria-hidden />}
        action={
          <Link href="/flotte/pro" className="flex min-h-11 items-center gap-1.5 rounded-full bg-muted px-3 text-sm font-semibold">
            <Briefcase className="size-4" aria-hidden /> Pro
          </Link>
        }
      />

      <div className="mx-4 grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1" role="tablist" aria-label="Rubrique">
        <OngletBouton actif={onglet === 'nouvelle'} onClick={() => setOnglet('nouvelle')}>
          Entreprises
        </OngletBouton>
        <OngletBouton
          actif={onglet === 'demandes'}
          onClick={() => {
            setOnglet('demandes')
            if (nonLues > 0) appel('/api/flotte/notifications', 'POST', { cote: 'client' }).then(() => mutate())
          }}
        >
          Mes demandes
          {nonLues > 0 && (
            <span className="flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
              {nonLues}
              <span className="sr-only"> notifications non lues</span>
            </span>
          )}
        </OngletBouton>
      </div>

      {onglet === 'nouvelle' ? <ListeEntreprises /> : !data ? <Chargement /> : <ListeDemandes data={data} onNouvelle={() => setOnglet('nouvelle')} />}
    </main>
  )
}

function ListeDemandes({ data, onNouvelle }: { data: MesDemandes; onNouvelle: () => void }) {
  const recentes = data.notifications.slice(0, 3)
  return (
    <div className="rise flex flex-col gap-3 px-4">
      {recentes.length > 0 && (
        <section aria-label="Dernières notifications" className="flex flex-col gap-2 rounded-3xl bg-accent p-4">
          {recentes.map((n) => (
            <p key={n.id} className="flex items-start gap-2 text-sm leading-relaxed text-accent-foreground">
              <Bell className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                <strong>{n.titre}</strong> · {n.texte} <span className="text-xs opacity-70">{ilYa(n.createdAt)}</span>
              </span>
            </p>
          ))}
        </section>
      )}
      {data.demandes.length === 0 ? (
        <EmptyState
          icon={<Inbox className="size-6" aria-hidden />}
          title="Aucune demande"
          message="Choisissez une entreprise de transport et décrivez votre marchandise."
          action={
            <button type="button" onClick={onNouvelle} className="min-h-11 font-semibold text-primary">
              Faire une demande
            </button>
          }
        />
      ) : (
        data.demandes.map((d) => (
          <Link key={d.id} href={`/flotte/demandes/${d.id}`} className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft transition active:scale-[0.99]">
            <div className="flex items-center justify-between gap-2">
              <Badge statut={d.statut} />
              <span className="text-xs text-muted-foreground">{ilYa(d.createdAt)}</span>
            </div>
            <p className="flex items-center gap-2 font-bold">
              <Package className="size-4 shrink-0 text-primary" aria-hidden />
              <span className="truncate">
                {d.quantite} · {d.categorieMarchandise}
              </span>
            </p>
            <p className="text-sm text-muted-foreground">
              {d.depart} → {d.destination} · {d.typeVehicule}
            </p>
            {d.entrepriseNom && <p className="text-sm font-semibold">{d.entrepriseNom}</p>}
          </Link>
        ))
      )}
    </div>
  )
}

export function FormulaireDemande({ entreprise }: { entreprise?: EntreprisePublique }) {
  const router = useRouter()
  const { profil } = useSila()
  const { data: catalogue } = useSWR<Catalogue>('/api/flotte/catalogue', fetcher)
  const [f, setF] = useState({
    entrepriseId: entreprise?.id ?? '',
    nom: `${profil.prenom} ${profil.nom}`.trim(),
    telephone: profil.telephone.includes('X') ? '' : profil.telephone,
    description: '',
    categorieMarchandise: '',
    typeVehicule: '',
    quantite: '',
    poidsKg: '',
    dimensions: '',
    depart: '',
    destination: '',
    zone: '',
    dateSouhaitee: '',
    infos: '',
  })
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const maj = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((x) => ({ ...x, [k]: e.target.value }))

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur('')
    setEnvoi(true)
    try {
      const r = await appel<{ id: string; destinataires: number }>('/api/flotte/demandes', 'POST', f)
      const cible = entreprise ? `&entreprise=${encodeURIComponent(entreprise.nom)}` : ''
      router.push(`/flotte/demandes/${r.id}?envoyee=${r.destinataires}${cible}`)
    } catch (err) {
      setErreur((err as Error).message)
      setEnvoi(false)
    }
  }

  const aujourdHui = new Date().toISOString().slice(0, 10)

  return (
    <form onSubmit={envoyer} className="rise flex flex-col gap-4 px-4">
      <fieldset className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft">
        <legend className="sr-only">Marchandise</legend>
        <h2 className="font-bold">La marchandise</h2>
        <Field label="Catégorie" htmlFor="categorie">
          <select id="categorie" required value={f.categorieMarchandise} onChange={maj('categorieMarchandise')} className={inputClass}>
            <option value="">Choisir…</option>
            {CATEGORIES_MARCHANDISE.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Description" htmlFor="description">
          <textarea id="description" required rows={3} value={f.description} onChange={maj('description')} placeholder="Ex. 200 sacs de riz de 50 kg" className={cn(inputClass, 'py-3 leading-6')} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Quantité" htmlFor="quantite">
            <input id="quantite" required value={f.quantite} onChange={maj('quantite')} placeholder="200 sacs" className={inputClass} />
          </Field>
          <Field label="Poids (kg)" htmlFor="poids" hint="facultatif">
            <input id="poids" type="number" inputMode="numeric" min={0} value={f.poidsKg} onChange={maj('poidsKg')} placeholder="10000" className={inputClass} />
          </Field>
        </div>
        <Field label="Dimensions (L × l × h)" htmlFor="dimensions" hint="facultatif">
          <input id="dimensions" value={f.dimensions} onChange={maj('dimensions')} placeholder="Ex. 2 × 1 × 1,5 m" maxLength={100} className={inputClass} />
        </Field>
        <Field label="Type de véhicule" htmlFor="vehicule">
          <select id="vehicule" required value={f.typeVehicule} onChange={maj('typeVehicule')} className={inputClass} disabled={!catalogue}>
            <option value="">{catalogue ? 'Choisir…' : 'Chargement…'}</option>
            {catalogue?.categories.map((c) => (
              <option key={c.id}>{c.nom}</option>
            ))}
          </select>
        </Field>
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft">
        <legend className="sr-only">Trajet</legend>
        <h2 className="font-bold">Le trajet</h2>
        <Field label="Départ" htmlFor="depart">
          <input id="depart" required value={f.depart} onChange={maj('depart')} placeholder="Madina, Conakry" className={inputClass} />
        </Field>
        <Field label="Destination" htmlFor="destination">
          <input id="destination" required value={f.destination} onChange={maj('destination')} placeholder="Kindia" className={inputClass} />
        </Field>
        <Field label="Zone" htmlFor="zone" hint={entreprise ? undefined : 'les transporteurs de cette zone seront prévenus'}>
          <select id="zone" required value={f.zone} onChange={maj('zone')} className={inputClass}>
            <option value="">Choisir…</option>
            {ZONES_FLOTTE.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
        </Field>
        <Field label="Date souhaitée" htmlFor="date">
          <input id="date" type="date" required min={aujourdHui} value={f.dateSouhaitee} onChange={maj('dateSouhaitee')} className={inputClass} />
        </Field>
        <Field label="Informations" htmlFor="infos" hint="facultatif">
          <textarea id="infos" rows={2} value={f.infos} onChange={maj('infos')} placeholder="Horaires, accès, manutention…" className={cn(inputClass, 'py-3 leading-6')} />
        </Field>
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft">
        <legend className="sr-only">Vos coordonnées</legend>
        <h2 className="font-bold">Vos coordonnées</h2>
        <Field label="Nom et prénom" htmlFor="nom">
          <input id="nom" required autoComplete="name" value={f.nom} onChange={maj('nom')} className={inputClass} />
        </Field>
        <Field label="Téléphone" htmlFor="telephone">
          <input id="telephone" required type="tel" inputMode="tel" autoComplete="tel" value={f.telephone} onChange={maj('telephone')} placeholder="+224 6XX XX XX XX" className={inputClass} />
        </Field>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {entreprise
            ? `Votre demande est envoyée uniquement à ${entreprise.nom}. Votre numéro ne lui est communiqué que si vous acceptez son offre.`
            : 'Votre numéro n’est communiqué qu’au transporteur dont vous acceptez l’offre.'}
        </p>
      </fieldset>

      <Erreur message={erreur} />
      <PrimaryButton type="submit" disabled={envoi}>
        <Send className="size-5" aria-hidden /> {envoi ? 'Envoi…' : 'Envoyer la demande'}
      </PrimaryButton>
    </form>
  )
}

function OngletBouton({ actif, onClick, children }: { actif: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={actif}
      onClick={onClick}
      className={cn('flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold', actif ? 'bg-card text-foreground shadow-soft' : 'text-muted-foreground')}
    >
      {children}
    </button>
  )
}
