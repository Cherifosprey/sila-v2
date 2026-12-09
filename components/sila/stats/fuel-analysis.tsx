'use client'

import { useState } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { Droplet, Fuel, Send, Wallet } from 'lucide-react'
import { DemoBadge } from '@/components/sila/primitives'
import { useSila } from '@/components/sila/sila-provider'
import { estimerLitres, profilConsommation, type Carburant } from '@/lib/sila-consommation'

const PRIX_LITRE_GNF = 12_000

const gnf = new Intl.NumberFormat('fr-FR')

export function FuelAnalysis({ data, periodeLabel }: { data: { x: string; km: number; minutes?: number }[]; periodeLabel: string }) {
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'error'>('idle')
  const { vehicules, activeVehiculeId } = useSila()
  const actif = vehicules.find(v => v.id === activeVehiculeId)
  const [saisie, setSaisie] = useState<Record<string,{ carburant: Carburant; moteur: string; conso: string }>>({})
  const key = actif?.id ?? ''
  const profil = saisie[key] ?? { carburant: 'inconnu' as Carburant, moteur: '', conso: '' }
  const modifier = (patch: Partial<typeof profil>) => setSaisie(old => ({...old,[key]: {...profil,...patch}}))
  const estimation = profilConsommation(actif)
  const consoSaisie = Number(profil.conso)
  const CONSO_L_100KM = profil.carburant === 'electrique' || !actif ? 0 : consoSaisie > 0 && consoSaisie <= 100 ? consoSaisie : (estimation ?? 0) * (profil.carburant === 'diesel' ? 0.85 : profil.carburant === 'hybride' ? 0.75 : 1)
  const calculPossible = !!actif && profil.carburant !== 'electrique' && CONSO_L_100KM > 0

  const rows = data.map((d) => {
    const litres = estimerLitres(d.km, d.minutes ?? 0, CONSO_L_100KM)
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

      <div className="rounded-3xl bg-card p-4 shadow-soft flex flex-col gap-3">
        <p className="font-semibold">{actif ? [actif.marque, actif.modele, actif.annee].join(' ') : 'Aucun véhicule actif'}</p>
        {actif ? <>
          <label className="text-sm">Carburant
            <select value={profil.carburant} onChange={e=>modifier({carburant:e.target.value as Carburant})} className="mt-1 block w-full rounded-xl border bg-background p-2">
              <option value="inconnu">Non renseigné</option><option value="essence">Essence</option><option value="diesel">Diesel</option><option value="hybride">Hybride</option><option value="electrique">Électrique</option>
            </select>
          </label>
          <label className="text-sm">Motorisation (facultatif)
            <input value={profil.moteur} onChange={e=>modifier({moteur:e.target.value})} placeholder="Ex. 1.6 L" className="mt-1 block w-full rounded-xl border bg-background p-2" />
          </label>
          {profil.carburant !== 'electrique' && <label className="text-sm">Consommation personnelle L/100 km (facultatif)
            <input type="number" min="0.1" max="100" step="0.1" value={profil.conso} onChange={e=>modifier({conso:e.target.value})} placeholder={String(estimation ?? '')} className="mt-1 block w-full rounded-xl border bg-background p-2"/>
          </label>}
          <p className="text-xs text-muted-foreground">Hypothèses indicatives, non données constructeur. Les réglages de cette analyse sont temporaires. Les ralentissements sont estimés à partir de la vitesse moyenne GPS.</p>
        </> : <p className="text-sm text-muted-foreground">Ajoutez un véhicule dans votre profil pour calculer une estimation.</p>}
        {profil.carburant === 'electrique' && <p className="text-sm">La consommation électrique en kWh n’est pas encore disponible.</p>}
      </div>
      <p className="text-xs text-muted-foreground">Économies de carburant : non calculables sans trajet de référence comparable. Aucun gain fictif n’est attribué à votre compte.</p>

      <div className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm text-muted-foreground">Dépense carburant · {periodeLabel}</p>
            <p className="font-display text-3xl font-bold tabular-nums">
              {calculPossible ? gnf.format(totalGnf) : '—'} <span className="text-base font-semibold">GNF</span>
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
        <Mini icon={<Fuel className="size-4" aria-hidden />} label="L / 100 km" value={calculPossible ? CONSO_L_100KM.toFixed(1) : "—"} />
      </ul>

      <button
        type="button"
        onClick={envoyer} disabled={!calculPossible}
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
