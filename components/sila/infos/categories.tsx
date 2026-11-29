import { CalendarDays, Car, Construction, Info, OctagonX, Siren, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { CategorieId } from '@/lib/sila-infos'

export const CATEGORIE_STYLE: Record<CategorieId, { icon: LucideIcon; tone: string; solid: string }> = {
  circulation: { icon: Car, tone: 'bg-modere/15 text-modere', solid: 'bg-modere text-deep' },
  'route-bloquee': { icon: OctagonX, tone: 'bg-dense/12 text-dense', solid: 'bg-dense text-primary-foreground' },
  accident: { icon: TriangleAlert, tone: 'bg-dense/12 text-dense', solid: 'bg-dense text-primary-foreground' },
  travaux: { icon: Construction, tone: 'bg-modere/15 text-modere', solid: 'bg-modere text-deep' },
  evenement: { icon: CalendarDays, tone: 'bg-primary/12 text-primary', solid: 'bg-primary text-primary-foreground' },
  alerte: { icon: Siren, tone: 'bg-dense/12 text-dense', solid: 'bg-dense text-primary-foreground' },
  local: { icon: Info, tone: 'bg-fluide/15 text-fluide', solid: 'bg-fluide text-primary-foreground' },
}
