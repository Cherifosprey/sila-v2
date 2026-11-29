'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { SilaLogo } from '@/components/sila/primitives'
import { useSila } from '@/components/sila/sila-provider'

export function HomeGate({ children }: { children: React.ReactNode }) {
  const { ready, onboarded } = useSila()
  const router = useRouter()

  useEffect(() => {
    if (ready && !onboarded) router.replace('/onboarding')
  }, [ready, onboarded, router])

  if (!ready || !onboarded) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary">
        <SilaLogo className="logo-in items-center" />
      </div>
    )
  }
  return <>{children}</>
}
