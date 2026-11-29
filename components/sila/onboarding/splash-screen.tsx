export function SplashScreen({ duration = 1600 }: { duration?: number }) {
  return (
    <main
      role="status"
      aria-label="Chargement de Sila"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-primary px-8 text-primary-foreground"
    >
      <div className="splash-in flex flex-col items-center gap-4">
        <div className="splash-frame rounded-[28px] border-[3px] border-dotted border-primary-foreground px-6 py-3">
          <span className="block font-sans text-7xl font-black leading-none tracking-tight">SILA</span>
        </div>
        <p className="text-pretty text-center text-xl font-semibold">La mobilité pour l&apos;Afrique</p>
      </div>

      <div
        className="mt-4 h-4 w-60 overflow-hidden rounded-full bg-primary-foreground/20 ring-1 ring-primary-foreground/25"
        role="progressbar"
        aria-label="Chargement"
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="splash-bar h-full rounded-full bg-gradient-to-r from-primary-foreground via-primary-foreground to-primary-foreground/50"
          style={{ animationDuration: `${duration}ms` }}
        />
      </div>
      <span className="sr-only">Chargement…</span>
    </main>
  )
}
