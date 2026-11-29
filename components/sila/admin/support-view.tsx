'use client'

import { useState } from 'react'
import { CircleCheck, Clock, Inbox, Send } from 'lucide-react'
import { AGENTS, type StatutTicket, type Ticket } from '@/lib/admin-extra'
import { formatNombre, formatRelative } from '@/lib/admin-format'
import { Badge, Btn, Card, Drawer, EmptyState, inputClass, Kpi, PageHeader, SearchField, SelectField, useToast } from './ui'

const STATUT: Record<StatutTicket, { label: string; tone: 'red' | 'amber' | 'green' }> = {
  ouvert: { label: 'Ouvert', tone: 'red' },
  'en-cours': { label: 'En cours', tone: 'amber' },
  resolu: { label: 'Résolu', tone: 'green' },
}
const PRIORITE = { basse: { label: 'Basse', tone: 'neutral' }, normale: { label: 'Normale', tone: 'blue' }, haute: { label: 'Haute', tone: 'red' } } as const

export function SupportView({ tickets: initial }: { tickets: Ticket[] }) {
  const toast = useToast()
  const [tickets, setTickets] = useState(initial)
  const [q, setQ] = useState('')
  const [statut, setStatut] = useState('tous')
  const [type, setType] = useState('tous')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [reponse, setReponse] = useState('')

  const selected = tickets.find((t) => t.id === selectedId) ?? null
  const filtered = tickets.filter(
    (t) =>
      (statut === 'tous' || t.statut === statut) &&
      (type === 'tous' || t.type === type) &&
      (!q.trim() || `${t.sujet} ${t.utilisateur} ${t.id}`.toLowerCase().includes(q.trim().toLowerCase())),
  )
  const update = (id: string, patch: Partial<Ticket>) => setTickets((l) => l.map((t) => (t.id === id ? { ...t, ...patch } : t)))

  const repondre = () => {
    if (!selected || reponse.trim().length < 2) return
    update(selected.id, {
      statut: selected.statut === 'ouvert' ? 'en-cours' : selected.statut,
      agent: selected.agent ?? AGENTS[0],
      messages: [...selected.messages, { de: 'agent', texte: reponse.trim(), date: new Date().toISOString() }],
    })
    setReponse('')
    toast('Réponse envoyée au client')
  }

  return (
    <>
      <PageHeader title="Support" description="Tickets d’assistance, réclamations et signalements des utilisateurs." />

      <section className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3" aria-label="Indicateurs">
        <Kpi label="Tickets ouverts" value={formatNombre(tickets.filter((t) => t.statut === 'ouvert').length)} icon={Inbox} spark={[4, 6, 5, 7, 6, 5, 6]} inverse />
        <Kpi label="En cours" value={formatNombre(tickets.filter((t) => t.statut === 'en-cours').length)} icon={Clock} spark={[3, 4, 5, 4, 5, 6, 5]} delay={40} />
        <Kpi label="Résolus" value={formatNombre(tickets.filter((t) => t.statut === 'resolu').length)} icon={CircleCheck} spark={[2, 3, 4, 4, 5, 6, 7]} delay={80} className="col-span-2 xl:col-span-1" />
      </section>

      <Card className="mt-6">
        <div className="grid gap-3 p-4 sm:grid-cols-3">
          <SearchField value={q} onChange={setQ} placeholder="Sujet, client ou numéro" />
          <SelectField label="Statut" value={statut} onChange={setStatut} options={[{ value: 'tous', label: 'Tous les statuts' }, { value: 'ouvert', label: 'Ouverts' }, { value: 'en-cours', label: 'En cours' }, { value: 'resolu', label: 'Résolus' }]} />
          <SelectField label="Type" value={type} onChange={setType} options={[{ value: 'tous', label: 'Tous les types' }, ...(['Assistance', 'Réclamation', 'Signalement', 'Paiement'] as const).map((t) => ({ value: t, label: t }))]} />
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="Aucun ticket" description="Aucun ticket ne correspond à ces filtres." />
        ) : (
          <ul className="divide-y border-t">
            {filtered.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => setSelectedId(t.id)} className="flex w-full flex-col gap-2 px-5 py-4 text-left transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{t.sujet}</span>
                    <Badge tone={STATUT[t.statut].tone}>{STATUT[t.statut].label}</Badge>
                    {t.priorite === 'haute' && <Badge tone="red">Priorité haute</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t.id} · {t.type} · {t.utilisateur} · {formatRelative(t.date)}
                    {t.agent && ` · ${t.agent}`}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Drawer
        open={!!selected}
        onClose={() => setSelectedId(null)}
        title={selected?.sujet ?? ''}
        subtitle={selected ? `${selected.id} · ${selected.utilisateur}` : undefined}
        footer={
          selected && (
            <div className="flex w-full flex-col gap-3">
              <textarea className={`${inputClass} min-h-20 py-2.5`} value={reponse} onChange={(e) => setReponse(e.target.value)} placeholder="Votre réponse au client" aria-label="Réponse" />
              <div className="flex justify-end gap-2">
                {selected.statut !== 'resolu' && (
                  <Btn
                    onClick={() => {
                      update(selected.id, { statut: 'resolu' })
                      toast('Ticket résolu')
                    }}
                  >
                    <CircleCheck className="size-4" /> Résoudre
                  </Btn>
                )}
                <Btn variant="primary" onClick={repondre}>
                  <Send className="size-4" /> Répondre
                </Btn>
              </div>
            </div>
          )
        }
      >
        {selected && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-2">
              <Badge tone={STATUT[selected.statut].tone}>{STATUT[selected.statut].label}</Badge>
              <Badge tone={PRIORITE[selected.priorite].tone}>Priorité {PRIORITE[selected.priorite].label.toLowerCase()}</Badge>
              <Badge>{selected.type}</Badge>
            </div>
            <SelectField
              label="Agent assigné"
              value={selected.agent ?? ''}
              onChange={(a) => {
                update(selected.id, { agent: a || null, statut: selected.statut === 'ouvert' && a ? 'en-cours' : selected.statut })
                toast(a ? `Ticket assigné à ${a}` : 'Assignation retirée')
              }}
              options={[{ value: '', label: 'Non assigné' }, ...AGENTS.map((a) => ({ value: a, label: a }))]}
            />
            <ol className="flex flex-col gap-3">
              {selected.messages.map((m, i) => (
                <li key={i} className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm ${m.de === 'agent' ? 'self-end bg-primary text-primary-foreground' : 'self-start bg-muted'}`}>
                  <p>{m.texte}</p>
                  <p className={`mt-1 text-xs ${m.de === 'agent' ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                    {m.de === 'agent' ? 'Support' : selected.utilisateur} · {formatRelative(m.date)}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </Drawer>
    </>
  )
}
