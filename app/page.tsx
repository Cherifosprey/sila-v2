import { HomeHero } from '@/components/sila/home/home-hero'
import { HomeJeBouge, PremiumBanner, ServicesRow, UniverseCards } from '@/components/sila/home/home-cards'
import { TrajetPlanner } from '@/components/sila/home/trajet-planner'
import { HomeGate } from '@/components/sila/onboarding/home-gate'

export default function HomePage() {
  return (
    <HomeGate>
      <main className="flex flex-col gap-5 pb-32">
        <HomeHero />
        <UniverseCards />
        <TrajetPlanner />
        <HomeJeBouge />
        <ServicesRow />
        <PremiumBanner />
      </main>
    </HomeGate>
  )
}
