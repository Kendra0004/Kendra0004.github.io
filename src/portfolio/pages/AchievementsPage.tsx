import { Award } from 'lucide-react'
import { portfolio } from '../../content'
import { PageHeader } from '../../ui/PageHeader'
import { Section } from '../../ui/Section'
import { PlaceholderBadge } from '../../ui/PlaceholderBadge'

export function AchievementsPage() {
  const { certifications } = portfolio

  return (
    <article>
      <PageHeader
        title="Achievements"
        lede="Certifications and notable achievements."
      />

      <Section>
        {certifications.length === 0 ? (
          <p className="text-ink-soft" role="status">
            No certifications or achievements recorded yet — owner input required.
          </p>
        ) : (
          <ul className="space-y-4">
            {certifications.map((cert) => (
              <li key={cert.id} className="panel-pixel flex gap-4 p-5">
                <span
                  className="flex size-10 shrink-0 items-center justify-center border-2 border-ink bg-washi"
                  aria-hidden="true"
                >
                  <Award size={16} />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-base">{cert.name}</h2>
                    <PlaceholderBadge status={cert.contentStatus} />
                  </div>
                  <p className="text-sm text-ink-soft">
                    {cert.issuer} · {cert.date}
                  </p>
                  {cert.credentialUrl ? (
                    <a
                      href={cert.credentialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm"
                    >
                      View credential
                    </a>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </article>
  )
}
