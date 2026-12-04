'use client'

import { useState } from 'react'
import {
  CircleCheck,
  CircleSlash,
  Copy,
  CreditCard,
  ExternalLink,
  KeyRound,
  MessageSquareText,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import type { EtatIntegrations, EtatPrestataire, ModeIntegration } from '@/lib/integrations-types'
import { Badge, Btn, Card, Drawer, PageHeader, SectionTitle, useToast } from './ui'

const ICONES = { sakitoo: MessageSquareText, chapchap: CreditCard } as const

const dateHeure = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

function Statut({ actif }: { actif: boolean }) {
  return actif ? (
    <Badge tone="green">
      <CircleCheck className="size-3.5" aria-hidden /> Connecté
    </Badge>
  ) : (
    <Badge tone="red">
      <CircleSlash className="size-3.5" aria-hidden /> Clé absente
    </Badge>
  )
}

function Cle({ label, presente }: { label: string; presente: boolean }) {
  return (
    <span className="flex items-center gap-1.5 text-sm">
      <KeyRound className={presente ? 'size-4 text-fluide' : 'size-4 text-muted-foreground'} aria-hidden />
      {label}
      <span className={presente ? 'font-medium text-foreground' : 'text-muted-foreground'}>
        {presente ? 'disponible' : 'absente'}
      </span>
    </span>
  )
}

export function IntegrationsView({ initial }: { initial: EtatIntegrations }) {
  const toast = useToast()
  const [etat, setEtat] = useState<EtatIntegrations>(initial)
  const [enTest, setEnTest] = useState<string | null>(null)
  const [bascule, setBascule] = useState<{ prestataire: EtatPrestataire; mode: ModeIntegration } | null>(null)
  const [envoi, setEnvoi] = useState(false)

  const rafraichir = async () => {
    const r = await fetch('/api/admin/integrations', { cache: 'no-store' })
    if (r.ok) setEtat((await r.json()) as EtatIntegrations)
  }

  const tester = async (prestataire: EtatPrestataire['id']) => {
    setEnTest(prestataire)
    try {
      const r = await fetch('/api/admin/integrations/tester', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prestataire }),
      })
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; message?: string; etat?: EtatIntegrations }
      if (d.etat) setEtat(d.etat)
      toast(d.ok ? (d.message ?? 'Connexion vérifiée.') : (d.message ?? 'Test impossible.'))
    } catch {
      toast('Test impossible : réseau indisponible.')
    } finally {
      setEnTest(null)
    }
  }

  const changerMode = async () => {
    if (!bascule) return
    setEnvoi(true)
    try {
      const r = await fetch('/api/admin/integrations/mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prestataire: bascule.prestataire.id, mode: bascule.mode, confirmation: true }),
      })
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; message?: string; etat?: EtatIntegrations }
      if (d.etat) setEtat(d.etat)
      toast(d.message ?? (d.ok ? 'Mode modifié.' : 'Changement refusé.'))
      if (d.ok) setBascule(null)
    } catch {
      toast('Changement impossible : réseau indisponible.')
    } finally {
      setEnvoi(false)
    }
  }

  const copier = async (valeur: string) => {
    try {
      await navigator.clipboard.writeText(valeur)
      toast('URL copiée.')
    } catch {
      toast('Copie impossible.')
    }
  }

  return (
    <>
      <PageHeader
        title="Intégrations API"
        description="Sakitoo SMS pour les codes de connexion, Chap Chap Pay pour les abonnements. Les clés restent côté serveur : seules leur présence et leur mode sont affichés."
        actions={
          <Btn variant="secondary" size="sm" onClick={rafraichir}>
            <RefreshCw className="size-4" aria-hidden /> Rafraîchir
          </Btn>
        }
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        {etat.prestataires.map((p) => {
          const Icone = ICONES[p.id]
          const production = p.mode === 'production'
          return (
            <Card key={p.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-3 p-5">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                    <Icone className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold">{p.nom}</h2>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{p.description}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Badge tone={production ? 'green' : 'amber'}>{production ? 'Production' : 'Test'}</Badge>
                  <Statut actif={p.cleActive} />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t px-5 py-3">
                {p.cleUnique ? (
                  <>
                    <Cle label="Clé API" presente={p.cles.test} />
                    <span className="text-xs text-muted-foreground">
                      Une seule clé : remplacez-la par la clé de production avant d’activer ce mode.
                    </span>
                  </>
                ) : (
                  <>
                    <Cle label="Clé test" presente={p.cles.test} />
                    <Cle label="Clé production" presente={p.cles.production} />
                  </>
                )}
              </div>

              <div className="border-t px-5 py-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Dernier test</p>
                {p.dernierTest ? (
                  <div className="mt-1.5 flex items-start gap-2">
                    {p.dernierTest.ok ? (
                      <CircleCheck className="mt-0.5 size-4 shrink-0 text-fluide" aria-hidden />
                    ) : (
                      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-dense" aria-hidden />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm leading-relaxed">{p.dernierTest.message}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {dateHeure(p.dernierTest.date)}
                        {p.dernierTest.mode ? ` · mode ${p.dernierTest.mode}` : ''}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 text-sm text-muted-foreground">Aucun test effectué pour le moment.</p>
                )}
              </div>

              <div className="flex flex-wrap gap-2 border-t px-5 py-4">
                <Btn variant="primary" size="sm" onClick={() => tester(p.id)} disabled={enTest === p.id || !p.cleActive}>
                  <PlugZap className="size-4" aria-hidden />
                  {enTest === p.id ? 'Test en cours…' : 'Tester la connexion'}
                </Btn>
                <Btn
                  variant="secondary"
                  size="sm"
                  onClick={() => setBascule({ prestataire: p, mode: production ? 'test' : 'production' })}
                >
                  <ShieldCheck className="size-4" aria-hidden />
                  {production ? 'Repasser en test' : 'Activer la production'}
                </Btn>
                <a
                  href={p.documentation}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  Documentation <ExternalLink className="size-3.5" aria-hidden />
                </a>
              </div>

              <div className="grid grid-cols-2 gap-px border-t bg-border">
                {p.statistiques.map((s) => (
                  <div key={s.label} className="bg-card px-5 py-3">
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                    <p className="text-lg font-semibold tabular-nums">{s.valeur}</p>
                  </div>
                ))}
              </div>

              <div className="border-t px-5 py-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Paramètres</p>
                <dl className="mt-2 flex flex-col gap-1.5">
                  {p.parametres.map((param) => (
                    <div key={param.label} className="flex flex-wrap justify-between gap-x-4 text-sm">
                      <dt className="text-muted-foreground">{param.label}</dt>
                      <dd className="min-w-0 break-words text-right font-medium">{param.valeur}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="mt-auto border-t px-5 py-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Activité récente</p>
                {p.journal.length === 0 ? (
                  <p className="mt-1 text-sm text-muted-foreground">Aucun événement enregistré.</p>
                ) : (
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {p.journal.slice(0, 5).map((l) => (
                      <li key={l.id} className="flex items-start gap-2 text-sm">
                        <span
                          className={`mt-1.5 size-2 shrink-0 rounded-full ${l.niveau === 'erreur' ? 'bg-dense' : l.niveau === 'succes' ? 'bg-fluide' : 'bg-muted-foreground'}`}
                          aria-hidden
                        />
                        <span className="min-w-0 flex-1 break-words">{l.message}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{dateHeure(l.creeLe)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          )
        })}
      </div>

      <Card>
        <SectionTitle
          title="Webhook Chap Chap Pay"
          hint="URL à déclarer dans le tableau de bord E-Commerce. Chaque notification est vérifiée par signature HMAC avant toute activation d’abonnement."
          action={
            <Btn variant="secondary" size="sm" onClick={() => copier(etat.webhookChapchap)}>
              <Copy className="size-4" aria-hidden /> Copier
            </Btn>
          }
        />
        <div className="px-5 pb-5 pt-3">
          <code className="block overflow-x-auto rounded-xl border bg-muted px-3 py-2 text-sm">{etat.webhookChapchap}</code>
          <p className="mt-2 text-xs text-muted-foreground">
            Application : {etat.urlApplication}. Le mode est commun aux deux prestataires : il détermine les clés utilisées et
            isole les sessions de test.
          </p>
        </div>
      </Card>

      <Drawer
        open={Boolean(bascule)}
        onClose={() => setBascule(null)}
        title={bascule?.mode === 'production' ? 'Activer le mode production ?' : 'Repasser en mode test ?'}
        subtitle={bascule?.prestataire.nom}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setBascule(null)} disabled={envoi}>
              Annuler
            </Btn>
            <Btn variant={bascule?.mode === 'production' ? 'danger' : 'primary'} onClick={changerMode} disabled={envoi}>
              {envoi ? 'Application…' : bascule?.mode === 'production' ? 'Confirmer la production' : 'Confirmer le mode test'}
            </Btn>
          </>
        }
      >
        {bascule?.mode === 'production' ? (
          <div className="flex flex-col gap-3 text-sm leading-relaxed">
            <p className="flex items-start gap-2 rounded-xl bg-dense-soft p-3 text-red-800 dark:text-red-200">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              En production, les SMS sont réellement envoyés et débités, et les paiements Chap Chap Pay sont réels.
            </p>
            <p>
              La clé de production est testée avant activation. Si elle est absente, invalide ou d’un autre type, le passage est
              refusé.
            </p>
            {bascule?.prestataire.cleUnique && (
              <p className="rounded-xl bg-modere-soft p-3 text-amber-900 dark:text-amber-200">
                Chap Chap Pay n’utilise qu’une clé : assurez-vous qu’elle a bien été remplacée par la clé de production dans les
                secrets avant de confirmer.
              </p>
            )}
            <p>Les sessions ouvertes en mode test seront fermées, et inversement.</p>
            <p className="text-muted-foreground">Le changement est journalisé avec votre identité.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 text-sm leading-relaxed">
            <p>
              Le mode test n’envoie aucun SMS, ne débite aucun crédit et accepte le code <strong>000000</strong> pour tout numéro
              au format valide, selon les règles du bac à sable Sakitoo.
            </p>
            <p>Les sessions ouvertes en production seront fermées.</p>
          </div>
        )}
      </Drawer>
    </>
  )
}
