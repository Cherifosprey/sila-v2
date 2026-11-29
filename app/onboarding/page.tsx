import type { Metadata } from 'next'
import { OnboardingFlow } from '@/components/sila/onboarding/onboarding-flow'

export const metadata: Metadata = { title: 'Bienvenue sur Sila' }

export default function OnboardingPage() {
  return <OnboardingFlow />
}
