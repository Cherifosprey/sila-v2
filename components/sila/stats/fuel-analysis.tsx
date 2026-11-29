'use client'

import { useState } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { Droplet, Fuel, Send, Wallet } from 'lucide-react'
import { DemoBadge } from '@/components/sila/primitives'
import { SavingsCard } from '@/components/sila/stats/savings-card'

const PRIX_LITRE_GNF = 12_000
const CONSO_L_100KM = 8

const gnf = new Intl.NumberFormat('fr-FR')

export function FuelAnalysis({ data, periodeLabel }: { data: { x: string; km: number }[]; periodeLabel: string }) {
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'error'>('idle')

  const rows = data.map((d) => {
    const litres = (d.km * CONSO_L_100KM) / 100
    return { x: d.x, litres, gnf: Math.round(litres * PRIX_LITRE_GNF) }
  })
  const totalKm = data.reduce((s, d) => s + d.km, 0)
  const totalLitres = rows.reduce((s, r) => s + r.litres, 0)
  const totalGnf = rows.reduce((s, r) => s + r.gnf, 0)
  const coutKm = totalKm ? Math.round(totalGnf / totalKm) : 0
  const pic = rows.reduce((a, b) => (b.gnf > a.gnf ? b : a), rows[0])

  const rapport = [
    `Rapport Sila — ${periodeLabel}`,
    `Distance : ${gnf.format(totalKm)} km`,
    `Carburant : ${gnf.format(Math.round(totalLitres))} L`,
    `Dépense carburant : ${gnf.format(totalGnf)} GNF`,
    `Coût par km : ${gnf.format(coutKm)} GNF`,
    `Estimation sur ${CONSO_L_100KM} L/100 km et ${gnf.format(PRIX_LITRE_GNF)} GNF/L.`,
  ].join('\n')

  async function envoyer() {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Rapport Sila', text: rapport })
        return
      }
      await navigator.clipboard.writeText(rapport)
      setShareState('copied')
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setShareState('error')
    }
  }

  return (
    <section className="flex flex-col gap-3 px-4" aria-labelledby="analyses-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="analyses-title" className="text-lg font-bold">Analyses carburant</h2>
        <span className="rounded-lg bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">Ultime</span>
      </div>

      <SavingsCard />

      <div className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm text-muted-foreground">Dépense carburant · {periodeLabel}</p>
            <p className="font-display text-3xl font-bold tabular-nums">
              {gnf.format(totalGnf)} <span className="text-base font-semibold">GNF</span>
            </p>
          </div>
          <DemoBadge label="Estimation" />
        </div>
        <div className="h-36">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
              <XAxis dataKey="x" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} interval={0} />
              <Tooltip
                cursor={{ fill: 'transparent' }}
                contentStyle={{ background: 'var(--card)', color: 'var(--card-foreground)', borderRadius: 12, border: 'none' }}
                formatter={(v) => [`${gnf.format(Number(v))} GNF`, 'Carburant']}
              />
              <Bar dataKey="gnf" fill="var(--modere)" radius={[8, 8, 8, 8]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {pic && pic.gnf > 0 && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            Plus grosse dépense : <span className="font-semibold text-foreground">{pic.x}</span> avec {gnf.format(pic.gnf)} GNF.
          </p>
        )}
      </div>

      <ul className="grid grid-cols-3 gap-2">
        <Mini icon={<Droplet className="size-4" aria-hidden />} label="Litres" value={gnf.format(Math.round(totalLitres))} />
        <Mini icon={<Wallet className="size-4" aria-hidden />} label="GNF / km" value={gnf.format(coutKm)} />
        <Mini icon={<Fuel className="size-4" aria-hidden />} label="L / 100 km" value={String(CONSO_L_100KM)} />
      </ul>

      <button
        type="button"
        onClick={envoyer}
        className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-4 font-semibold text-primary-foreground shadow-lift active:scale-[0.98]"
      >
        <Send className="size-5" aria-hidden />
        Envoyer mon rapport
      </button>
      <p className="text-xs leading-relaxed text-muted-foreground" aria-live="polite">
        {shareState === 'copied'
          ? 'Rapport copié : collez-le dans WhatsApp, SMS ou e-mail.'
          : shareState === 'error'
            ? 'Impossible d’envoyer le rapport sur cet appareil.'
            : `Estimation calculée sur ${CONSO_L_100KM} L/100 km et un prix de référence de ${gnf.format(PRIX_LITRE_GNF)} GNF/L, à ajuster selon votre véhicule.`}
      </p>
    </section>
  )
}

function Mini({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <li className="flex flex-col gap-1 rounded-2xl bg-card p-3 shadow-soft">
      <span className="text-primary">{icon}</span>
      <span className="text-base font-bold tabular-nums">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </li>
  )
}
