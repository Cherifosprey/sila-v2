export default function Loading() {
  return (
    <div role="status" aria-label="Chargement" className="flex flex-col gap-4 pb-32">
      <div className="pt-safe h-44 animate-pulse rounded-b-[32px] bg-primary/80" />
      <div className="mx-4 h-24 animate-pulse rounded-3xl bg-muted" />
      <div className="mx-4 grid grid-cols-2 gap-3">
        <div className="h-36 animate-pulse rounded-3xl bg-muted" />
        <div className="h-36 animate-pulse rounded-3xl bg-muted" />
      </div>
      <div className="mx-4 h-28 animate-pulse rounded-3xl bg-muted" />
      <div className="mx-4 h-28 animate-pulse rounded-3xl bg-muted" />
      <span className="sr-only">Chargement…</span>
    </div>
  )
}
