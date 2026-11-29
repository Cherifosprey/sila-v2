'use client'

import { useState } from 'react'
import { Mail, Send } from 'lucide-react'
import { useSila } from '@/components/sila/sila-provider'
import { SILA_CONTACT_EMAIL } from '@/lib/sila-data'
import { cn } from '@/lib/utils'

const inputClass =
  'min-h-12 w-full rounded-2xl bg-muted px-4 text-base text-foreground outline-none ring-primary placeholder:text-muted-foreground focus-visible:ring-2'

export function DataRequestForm() {
  const { profil } = useSila()
  const [entreprise, setEntreprise] = useState('')
  const [contact, setContact] = useState([profil.prenom, profil.nom].filter(Boolean).join(' '))
  const [telephone, setTelephone] = useState(profil.telephone.includes('X') ? '' : profil.telephone)
  const [message, setMessage] = useState('')

  const valid = entreprise.trim().length > 1 && message.trim().length > 4
  const subject = `Demande Sila Data — ${entreprise.trim() || 'Entreprise'}`
  const body = [
    `Entreprise : ${entreprise.trim()}`,
    `Contact : ${contact.trim()}`,
    `Téléphone : ${telephone.trim()}`,
    '',
    message.trim(),
  ].join('\n')
  const href = `mailto:${SILA_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Mail className="size-4 shrink-0 text-primary" aria-hidden />
        Votre demande sera envoyée à <span className="font-semibold text-foreground">{SILA_CONTACT_EMAIL}</span>
      </p>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Entreprise
        <input className={inputClass} value={entreprise} onChange={(e) => setEntreprise(e.target.value)} placeholder="Nom de votre entreprise" autoComplete="organization" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Votre nom
        <input className={inputClass} value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Prénom et nom" autoComplete="name" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Téléphone
        <input className={inputClass} value={telephone} onChange={(e) => setTelephone(e.target.value)} placeholder="6XX XX XX XX" inputMode="tel" autoComplete="tel" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Votre message
        <textarea
          className={cn(inputClass, 'min-h-28 py-3 leading-relaxed')}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Quelles données vous intéressent ? Axes, période, usage…"
        />
      </label>
      <a
        href={valid ? href : undefined}
        aria-disabled={!valid}
        target="_blank"
        rel="noreferrer"
        className={cn(
          'flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-primary-foreground shadow-lift',
          !valid && 'pointer-events-none opacity-50',
        )}
      >
        <Send className="size-4" aria-hidden /> Envoyer la demande
      </a>
    </div>
  )
}
