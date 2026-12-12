import { portfolio, timeline } from '../../content'
import { formatPeriod } from '../../lib/format'
import { PageHeader } from '../../ui/PageHeader'
import { Section } from '../../ui/Section'
import { PlaceholderBadge } from '../../ui/PlaceholderBadge'

export function ExperiencePage() {
  const { employment } = portfolio
  const employmentTimeline = timeline.filter((entry) => entry.kind === 'employment')

  return (
    <article>
      <PageHeader
        title="Experience"
        lede="Professional employment history, responsibilities and technologies."
      />

      <Section title="Timeline">
        <ol className="space-y-3">
          {employmentTimeline.map((entry) => (
            <li key={entry.id} className="flex flex-wrap gap-x-3 gap-y-1">
              <span className="w-40 text-sm text-ink-soft">{entry.date}</span>
              <span className="font-semibold text-ink">{entry.title}</span>
              <span className="text-sm text-ink-soft">— {entry.subtitle}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Details">
        <div className="space-y-6">
          {employment.map((job) => (
            <article key={job.id} className="panel-pixel p-5">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-base">{job.position}</h3>
                <PlaceholderBadge status={job.contentStatus} />
              </div>
              <p className="text-sm text-ink-soft">
                {job.employer} · {formatPeriod(job.start, job.end, job.current)}
              </p>

              <div className="mt-4 grid gap-5 md:grid-cols-2">
                <div>
                  <h4 className="mb-2 text-sm font-semibold text-ink">Responsibilities</h4>
                  <ul className="list-inside list-disc space-y-1 text-sm text-ink-soft">
                    {job.responsibilities.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="mb-2 text-sm font-semibold text-ink">Technologies</h4>
                  <ul className="flex flex-wrap gap-2">
                    {job.technologies.map((tech) => (
                      <li
                        key={tech}
                        className="border-2 border-line bg-washi px-2 py-0.5 text-xs text-ink-soft"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                  {job.achievements.length > 0 ? (
                    <>
                      <h4 className="mb-2 mt-4 text-sm font-semibold text-ink">Achievements</h4>
                      <ul className="list-inside list-disc space-y-1 text-sm text-ink-soft">
                        {job.achievements.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      </Section>
    </article>
  )
}
