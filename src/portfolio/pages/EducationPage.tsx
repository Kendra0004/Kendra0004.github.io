import { portfolio } from '../../content'
import { formatPeriod } from '../../lib/format'
import { PageHeader } from '../../ui/PageHeader'
import { Section } from '../../ui/Section'
import { PlaceholderBadge } from '../../ui/PlaceholderBadge'

export function EducationPage() {
  const { education, certifications } = portfolio

  return (
    <article>
      <PageHeader title="Education" lede="Academic history." />

      <Section title="Degrees">
        <div className="space-y-6">
          {education.map((entry) => (
            <article key={entry.id} className="panel-pixel p-5">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-base">
                  {entry.degree} in {entry.field}
                </h3>
                <PlaceholderBadge status={entry.contentStatus} />
              </div>
              <p className="text-sm text-ink-soft">
                {entry.institution} · {formatPeriod(entry.start, entry.end)}
              </p>

              {entry.coursework.length > 0 ? (
                <>
                  <h4 className="mb-2 mt-4 text-sm font-semibold text-ink">Relevant coursework</h4>
                  <ul className="flex flex-wrap gap-2">
                    {entry.coursework.map((course) => (
                      <li
                        key={course}
                        className="border-2 border-line bg-washi px-2 py-0.5 text-xs text-ink-soft"
                      >
                        {course}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}

              {entry.achievements.length > 0 ? (
                <>
                  <h4 className="mb-2 mt-4 text-sm font-semibold text-ink">Achievements</h4>
                  <ul className="list-inside list-disc space-y-1 text-sm text-ink-soft">
                    {entry.achievements.map((achievement) => (
                      <li key={achievement}>{achievement}</li>
                    ))}
                  </ul>
                </>
              ) : null}
            </article>
          ))}
        </div>
      </Section>

      <Section title="Certifications">
        {certifications.length === 0 ? (
          <p className="text-ink-soft">No certifications recorded yet — owner input required.</p>
        ) : (
          <ul className="space-y-3">
            {certifications.map((cert) => (
              <li key={cert.id} className="panel-pixel p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-base">{cert.name}</h3>
                  <PlaceholderBadge status={cert.contentStatus} />
                </div>
                <p className="text-sm text-ink-soft">
                  {cert.issuer} · {cert.date}
                </p>
                {cert.credentialUrl ? (
                  <a href={cert.credentialUrl} target="_blank" rel="noopener noreferrer" className="text-sm">
                    View credential
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Section>
    </article>
  )
}
