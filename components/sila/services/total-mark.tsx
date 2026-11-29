import { cn } from '@/lib/utils'

export function TotalEnergiesMark({ size = 'md', className }: { size?: 'sm' | 'md'; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center self-start rounded-xl bg-card font-display font-extrabold tracking-tight shadow-soft',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-2 text-sm',
        className,
      )}
    >
      <span className="text-dense">Total</span>
      <span className="text-primary">Energies</span>
    </span>
  )
}
