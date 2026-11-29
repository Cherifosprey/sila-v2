import { SilaMark } from '@/components/sila/primitives'
import { Deconnexion } from './ui'

export function EnteteEspace({
  titre,
  nom,
  espace,
  largeur = 'max-w-6xl',
}: {
  titre: string
  nom: string
  espace: 'total' | 'agent'
  largeur?: string
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <div className={`mx-auto flex h-16 w-full items-center gap-3 px-4 lg:h-20 lg:px-8 ${largeur}`}>
        <SilaMark />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-bold text-foreground">{titre}</span>
          <span className="truncate text-xs text-muted-foreground">{nom}</span>
        </div>
        <Deconnexion espace={espace} />
      </div>
    </header>
  )
}
