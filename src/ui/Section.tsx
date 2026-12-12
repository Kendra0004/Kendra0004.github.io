import type { ReactNode } from 'react'

interface SectionProps {
  title?: string
  children: ReactNode
  className?: string
}

export function Section({ title, children, className = '' }: SectionProps) {
  return (
    <section className={`mb-10 ${className}`}>
      {title ? <h2 className="mb-4 text-lg text-ink">{title}</h2> : null}
      {children}
    </section>
  )
}
