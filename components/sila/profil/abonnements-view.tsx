'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronRight, Truck } from 'lucide-react'
import { OffreChooser } from '@/components/sila/abonnement/offre-chooser'
import { PageHeader } from '@/components/sila/primitives'
import { useSila } from '@/components/sila/sila-provider'

export function AbonnementsView() {
  const { plan, setPlan, entreprise, activerPro } = useSila()
  const router = useRouter()

  return (
    <main className="flex flex-col gap-5 pb-32">
      <PageHeader title="Abonnements" subtitle="Choisissez l’offre qui vous correspond" back="/profil" />

      {entreprise && (
        <Link href="/flotte/pro" className="mx-4 flex items-center gap-3 rounded-3xl bg-deep p-4 text-deep-foreground shadow-soft">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Truck className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">Flotte Pro actif</span>
            <span className="block truncate text-sm text-deep-foreground/75">{entreprise} · Ouvrir ma flotte</span>
          </span>
          <ChevronRight className="size-5" aria-hidden />
        </Link>
      )}

      <div className="px-4">
        <OffreChooser
          plan={plan}
          onSelectPlan={setPlan}
          entreprise={entreprise}
          onActiverPro={(nom) => {
            activerPro(nom)
            router.push('/flotte/pro')
          }}
          proLabel={entreprise ? 'Ouvrir mon espace Flotte Pro' : 'Activer Flotte Pro'}
        />
      </div>

      <p className="px-4 text-center text-xs text-muted-foreground">Paiement mobile (Orange Money, MTN MoMo) bientôt disponible. Changement d’offre simulé en démonstration.</p>
    </main>
  )
}
