'use client'

import { useMemo, useState } from 'react'
import { BellRing, CalendarClock, Eye, Send } from 'lucide-react'
import type { NotificationEnvoyee, UserAdmin } from '@/lib/admin-extra'
import { formatNombre, formatRelative } from '@/lib/admin-format'
import { Badge, Btn, Card, Field, inputClass, Kpi, PageHeader, SectionTitle, SelectField, Segmented, useToast } from './ui'

type Canal = 'push' | 'sms'
type Ciblage = 'tous' | 'offre' | 'ville' | 'pays' | 'individuel'

export function NotificationsView({ historique: initial, users }: { historique: NotificationEnvoyee[]; users: UserAdmin[] }) {
  const toast = useToast()
  const [historique, setHistorique] = useState(initial)
  const [titre, setTitre] = useState('')
  const [message, setMessage] = useState('')
  const [canal, setCanal] = useState<Canal>('push')
  const [ciblage, setCiblage] = useState<Ciblage>('tous')
  const [valeur, setValeur] = useState('')
  const [programmee, setProgrammee] = useState('')

  const villes = useMemo(() => [...new Set(users.map((u) => u.ville))], [users])
  const pays = useMemo(() => [...new Set(users.map((u) => u.pays))], [users])

  const options = useMemo(() => {
    if (ciblage === 'offre') return [{ value: 'standard', label: 'Sila Standard' }, { value: 'ultime', label: 'Sila Ultime' }, { value: 'pro', label: 'Flotte Pro' }, { value: 'data', label: 'Sila Data' }]
    if (ciblage === 'ville') return villes.map((v) => ({ value: v, label: v }))
    if (ciblage === 'pays') return pays.map((v) => ({ value: v, label: v }))
    if (ciblage === 'individuel') return users.slice(0, 30).map((u) => ({ value: u.id, label: `${u.nom} · ${u.telephone}` }))
    return []
  }, [ciblage, villes, pays, users])

  const destinataires = users.filter((u) => {
    if (ciblage === 'tous') return true
    if (!valeur) return false
    if (ciblage === 'offre') return u.offre === valeur
    if (ciblage === 'ville') return u.ville === valeur
    if (ciblage === 'pays') return u.pays === valeur
    return u.id === valeur
  }).length

  const libelleCible = ciblage === 'tous' ? 'Tous les utilisateurs' : options.find((o) => o.value === valeur)?.label ?? ''

  const envoyer = () => {
    if (titre.trim().length < 3 || message.trim().length < 5) {
      toast('Renseignez le titre et le message')
      return
    }
    if (ciblage !== 'tous' && !valeur) {
      toast('Choisissez la cible de la notification')
      return
    }
    const plan = programmee ? new Date(programmee).toISOString() : null
    setHistorique((l) => [
      { id: `n${l.length + 1}`, titre: titre.trim(), message: message.trim(), cible: libelleCible, envoyes: plan ? 0 : destinataires, ouverts: 0, statut: plan ? 'programmee' : 'envoyee', date: plan ?? new Date().toISOString() },
      ...l,
    ])
    toast(plan ? 'Notification programmée' : `Notification envoyée à ${formatNombre(destinataires)} utilisateurs`)
    setTitre('')
    setMessage('')
    setProgrammee('')
  }

  const totalEnvoyes = historique.reduce((s, n) => s + n.envoyes, 0)
  const totalOuverts = historique.reduce((s, n) => s + n.ouverts, 0)
  const taux = totalEnvoyes ? Math.round((totalOuverts / totalEnvoyes) * 100) : 0

  return (
    <>
      <PageHeader title="Notifications" description="Envoyez des messages push ou SMS à un utilisateur, une ville ou tous vos abonnés." />

      <section className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3" aria-label="Indicateurs">
        <Kpi label="Notifications envoyées" value={formatNombre(totalEnvoyes)} icon={BellRing} spark={[10, 20, 40, 60, 80, 100, totalEnvoyes]} />
        <Kpi label="Taux d’ouverture" value={`${taux} %`} icon={Eye} spark={[70, 74, 78, 77, 80, 82, taux]} delay={40} />
        <Kpi label="Programmées" value={formatNombre(historique.filter((n) => n.statut === 'programmee').length)} icon={CalendarClock} delay={80} className="col-span-2 xl:col-span-1" />
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <SectionTitle title="Nouvelle notification" />
          <div className="flex flex-col gap-4 p-5 pt-4">
            <Segmented
              label="Canal d’envoi"
              value={canal}
              onChange={setCanal}
              options={[{ value: 'push', label: 'Push' }, { value: 'sms', label: 'SMS' }]}
            />
            <Field label="Titre">
              <input className={inputClass} value={titre} onChange={(e) => setTitre(e.target.value)} maxLength={60} placeholder="Ex. Trafic dense sur le Prince" />
            </Field>
            <Field label="Message" hint={`${message.length} / ${canal === 'sms' ? 160 : 240}`}>
              <textarea className={`${inputClass} min-h-24 py-2.5`} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={canal === 'sms' ? 160 : 240} placeholder="Votre message" />
            </Field>
            <SelectField
              label="Cible"
              value={ciblage}
              onChange={(v) => {
                setCiblage(v as Ciblage)
                setValeur('')
              }}
              options={[
                { value: 'tous', label: 'Tous les utilisateurs' },
                { value: 'offre', label: 'Par abonnement' },
                { value: 'ville', label: 'Par ville' },
                { value: 'pays', label: 'Par pays' },
                { value: 'individuel', label: 'Un utilisateur' },
              ]}
            />
            {ciblage !== 'tous' && <SelectField label="Choisir" value={valeur} onChange={setValeur} options={[{ value: '', label: 'Sélectionner…' }, ...options]} />}
            <Field label="Programmer l’envoi" hint="Laissez vide pour envoyer maintenant">
              <input className={inputClass} type="datetime-local" value={programmee} onChange={(e) => setProgrammee(e.target.value)} />
            </Field>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-muted px-4 py-3 text-sm">
              <span className="text-muted-foreground">Destinataires</span>
              <span className="font-semibold tabular-nums">{formatNombre(destinataires)}</span>
            </div>
            <Btn variant="primary" onClick={envoyer}>
              <Send className="size-4" /> {programmee ? 'Programmer' : 'Envoyer maintenant'}
            </Btn>
          </div>
        </Card>

        <Card className="lg:col-span-3">
          <SectionTitle title="Historique" hint="Envois récents et programmés" />
          <ul className="mt-2 divide-y px-5 pb-2">
            {historique.map((n) => (
              <li key={n.id} className="py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">{n.titre}</p>
                  <Badge tone={n.statut === 'envoyee' ? 'green' : 'blue'}>{n.statut === 'envoyee' ? 'Envoyée' : 'Programmée'}</Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{n.message}</p>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {n.cible} · {formatRelative(n.date)}
                  {n.statut === 'envoyee' && ` · ${n.envoyes} envoyées, ${n.ouverts} ouvertes`}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </>
  )
}
