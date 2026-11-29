import { Info } from 'lucide-react'
import type { Bloc, DocumentLegal } from '@/lib/sila-legal'

function Texte({ text }: { text: string }) {
  const parts = text.split(/(\[\[[^\]]+\]\])/g)
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('[[') ? (
          <mark key={i} className="rounded-md bg-modere/15 px-1 py-0.5 font-medium text-foreground">
            <span className="sr-only">Champ à compléter : </span>
            {part.slice(2, -2)}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  )
}

function Rendu({ bloc }: { bloc: Bloc }) {
  switch (bloc.type) {
    case 'p':
      return (
        <p className="leading-relaxed text-pretty">
          <Texte text={bloc.text} />
        </p>
      )
    case 'list':
      return (
        <ul className="flex flex-col gap-2">
          {bloc.items.map((item) => (
            <li key={item} className="flex gap-2 leading-relaxed">
              <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
              <span className="text-pretty">
                <Texte text={item} />
              </span>
            </li>
          ))}
        </ul>
      )
    case 'note':
      return (
        <p className="flex gap-2 rounded-2xl bg-muted p-3 text-sm leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span className="text-pretty">{bloc.text}</span>
        </p>
      )
    case 'table':
      return (
        <div className="overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-80 text-left text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr>
                {bloc.head.map((h) => (
                  <th key={h} scope="col" className="px-3 py-2 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {bloc.rows.map((row) => (
                <tr key={row.join('|')}>
                  {row.map((cell, i) => (
                    <td key={i} className={i === 0 ? 'px-3 py-2 font-medium' : 'px-3 py-2 text-muted-foreground'}>
                      <Texte text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
  }
}

export function LegalDocument({ doc }: { doc: DocumentLegal }) {
  return (
    <article className="flex flex-col gap-4 px-4">
      <p className="px-1 text-sm text-muted-foreground">
        Dernière mise à jour : <Texte text={doc.version} />
      </p>
      {doc.sections.map((s) => (
        <section key={s.titre} className="flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-soft">
          <h2 className="text-lg font-bold text-balance">{s.titre}</h2>
          {s.blocs.map((b, i) => (
            <Rendu key={i} bloc={b} />
          ))}
        </section>
      ))}
    </article>
  )
}
