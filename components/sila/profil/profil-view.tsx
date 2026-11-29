'use client'

import { useRouter } from 'next/navigation'
import { Bell, Car, ChartColumn, Crown, Globe, HelpCircle, LogOut, RotateCcw, Settings, Shield } from 'lucide-react'
import { ListRow } from '@/components/sila/primitives'
import { useSila } from '@/components/sila/sila-provider'
import { PLANS } from '@/lib/sila-data'

export function ProfilView() {
  const { prenom, profil, plan, vehicules, resetOnboarding } = useSila()
  const router = useRouter()
  const planName = PLANS.find((p) => p.id === plan)?.name ?? 'Sila Standard'
  const restart = () => {
    resetOnboarding()
    router.replace('/onboarding')
  }

  return (
    <main className="flex flex-col gap-5 pb-32">
      <header className="pt-safe bg-deep px-4 pb-16 text-deep-foreground">
        <h1 className="pt-4 text-xl font-bold">Mon profil</h1>
        <div className="mt-5 flex items-center gap-4">
          <span className="flex size-16 items-center justify-center rounded-full bg-primary font-display text-2xl font-bold text-primary-foreground" aria-hidden>
            {prenom[0]}
          </span>
          <div>
            <p className="text-xl font-bold">
              {prenom} {profil.nom}
            </p>
            <p className="text-sm text-deep-foreground/75">
              +224 {profil.telephone} · {profil.ville}
            </p>
          </div>
        </div>
      </header>

      <a href="/abonnements" className="-mt-16 mx-4 flex items-center gap-3 rounded-3xl bg-card p-4 shadow-lift">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-deep text-gold">
          <Crown className="size-6" aria-hidden />
        </span>
        <span className="flex-1">
          <span className="block text-sm text-muted-foreground">Votre abonnement</span>
          <span className="block font-bold">{planName}</span>
        </span>
        <span className="text-sm font-semibold text-primary">Gérer</span>
      </a>

      <MenuGroup title="Mobilité">
        <ListRow href="/vehicules" icon={<Car className="size-5" />} title="Mes véhicules" subtitle={`${vehicules.length} véhicule${vehicules.length > 1 ? 's' : ''} enregistré${vehicules.length > 1 ? 's' : ''}`} />
        <ListRow href="/statistiques" icon={<ChartColumn className="size-5" />} title="Mes statistiques" subtitle="Distance, temps, trajets" />
        <ListRow href="/notifications" icon={<Bell className="size-5" />} title="Notifications" subtitle="Alertes trafic et compte" />
      </MenuGroup>

      <MenuGroup title="Compte">
        <ListRow href="/parametres" icon={<Settings className="size-5" />} title="Paramètres" subtitle="Thème, langue, pays" />
        <ListRow href="/parametres" icon={<Shield className="size-5" />} title="Confidentialité" subtitle="Données de localisation" />
        <ListRow href="/parametres" icon={<Globe className="size-5" />} title="Pays et ville" subtitle="Guinée · Conakry" />
        <ListRow href="/parametres" icon={<HelpCircle className="size-5" />} title="Aide et support" />
      </MenuGroup>

      <button type="button" onClick={restart} className="mx-4 flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-accent font-semibold text-accent-foreground transition active:scale-[0.98]">
        <RotateCcw className="size-5" aria-hidden /> Recommencer comme nouvel utilisateur
      </button>
      <button type="button" onClick={restart} className="mx-4 flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-card font-semibold text-dense shadow-soft transition active:scale-[0.98]">
        <LogOut className="size-5" aria-hidden /> Se déconnecter
      </button>
      <p className="text-center text-xs text-muted-foreground">Sila · version de démonstration</p>
    </main>
  )
}

function MenuGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2 px-4">
      <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      <div className="flex flex-col divide-y divide-border overflow-hidden rounded-3xl bg-card shadow-soft">{children}</div>
    </section>
  )
}
