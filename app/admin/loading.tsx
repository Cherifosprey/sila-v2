export default function AdminLoading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Chargement">
      <div className="mb-6 h-8 w-64 rounded-xl bg-muted" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-36 rounded-2xl border bg-card" />
        ))}
      </div>
      <div className="mt-4 h-80 rounded-2xl border bg-card" />
    </div>
  )
}
