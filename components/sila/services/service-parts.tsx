import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, Bell, MapPin, Navigation, Phone } from 'lucide-react'
import { DemoBadge } from '@/components/sila/primitives'
import { cn } from '@/lib/utils'

export function PhotoHero({
  image,
  title,
  subtitle,
  back = '/services',
  children,
}: {
  image: string
  title: string
  subtitle: string
  back?: string
  children?: React.ReactNode
}) {
  return (
    <header className="relative overflow-hidden rounded-b-[36px] bg-deep text-deep-foreground">
      <Image src={image} alt="" fill priority sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-deep/70 via-deep/30 to-deep/90" aria-hidden />
      <div className="pt-safe relative flex flex-col gap-10 px-4 pb-6">
        <div className="flex items-center justify-between pt-2">
          <Link href={back} aria-label="Retour" className="flex size-11 items-center justify-center rounded-full bg-destructive text-primary-foreground shadow-soft transition active:scale-95 active:brightness-90">
            <ArrowLeft className="size-6" strokeWidth={2.5} />
          </Link>
          <div className="flex items-center gap-2">
            <span className="glass-dark flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold">
              <MapPin className="size-4" aria-hidden />
              Conakry
            </span>
            <Link href="/notifications" aria-label="Notifications" className="glass-dark flex size-11 items-center justify-center rounded-full">
              <Bell className="size-5" />
            </Link>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-3xl font-bold leading-tight text-balance">{title}</h1>
          <p className="text-base leading-relaxed text-deep-foreground/85 text-pretty">{subtitle}</p>
        </div>
        {children}
      </div>
    </header>
  )
}

export function DetailGallery({ images, alt, back }: { images: string[]; alt: string; back: string }) {
  return (
    <div className="relative">
      <ul className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto" aria-label="Galerie photo">
        {images.map((src, i) => (
          <li key={src + i} className="relative h-80 w-full shrink-0 snap-center">
            <Image src={src} alt={`${alt} — photo ${i + 1}`} fill sizes="100vw" priority={i === 0} className="object-cover" />
          </li>
        ))}
      </ul>
      <div className="pt-safe pointer-events-none absolute inset-x-0 top-0 flex justify-between px-4 pt-2">
        <Link href={back} aria-label="Retour" className="pointer-events-auto flex size-11 items-center justify-center rounded-full bg-destructive text-primary-foreground shadow-soft transition active:scale-95 active:brightness-90">
          <ArrowLeft className="size-6" strokeWidth={2.5} />
        </Link>
        {images.length > 1 && <span className="glass flex h-8 items-center self-center rounded-full px-3 text-xs font-semibold">{images.length} photos</span>}
      </div>
    </div>
  )
}

export function DetailSheet({ children }: { children: React.ReactNode }) {
  return <div className="relative -mt-8 flex flex-col gap-5 rounded-t-[32px] bg-background px-4 pb-36 pt-6">{children}</div>
}

export function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-muted-foreground">{label}</span>
        <span className="block text-[15px] font-medium">{value}</span>
      </span>
    </div>
  )
}

export function StickyActions({ phone, mapsTo }: { phone?: string; mapsTo: string }) {
  return (
    <div className="pb-safe fixed inset-x-0 bottom-24 z-30 mx-auto flex max-w-md gap-2 px-4">
      {phone && (
        <a href={`tel:${phone.replace(/\s|X/g, '')}`} className="glass flex min-h-13 flex-1 items-center justify-center gap-2 rounded-2xl font-semibold shadow-soft">
          <Phone className="size-5" aria-hidden />
          Contacter
        </a>
      )}
      <Link href={mapsTo} className="flex min-h-13 flex-[1.4] items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-primary-foreground shadow-lift">
        <Navigation className="size-5" aria-hidden />Y aller
      </Link>
    </div>
  )
}

export function PendingNote({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('flex flex-col gap-2 rounded-2xl bg-muted p-4', className)}>
      <DemoBadge />
      <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>
    </div>
  )
}
