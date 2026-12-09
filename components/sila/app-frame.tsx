'use client'

import { usePathname } from 'next/navigation'

// The phone-width frame wraps the consumer app; the admin space uses the full screen.
export function AppFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (['/admin', '/portail', '/total', '/agent', '/services/itineraire'].some((p) => pathname === p || pathname.startsWith(`${p}/`))) return <>{children}</>
  return <div className="relative mx-auto min-h-dvh max-w-md overflow-x-clip bg-background md:shadow-2xl">{children}</div>
}
