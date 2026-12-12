import { portfolio } from '../../content'
import { PageHeader } from '../../ui/PageHeader'
import { Section } from '../../ui/Section'
import { PlaceholderBadge } from '../../ui/PlaceholderBadge'

export function SkillsPage() {
  const { skills } = portfolio

  return (
    <article>
      <PageHeader title="Skills" lede="Technical skills grouped by category." />

      <div className="grid gap-6 md:grid-cols-2">
        {skills.map((group) => (
          <Section key={group.category} title={group.category} className="mb-0">
            <div className="panel-pixel p-5">
              <div className="mb-3">
                <PlaceholderBadge status={group.contentStatus} />
              </div>
              <ul className="flex flex-wrap gap-2">
                {group.skills.map((skill) => (
                  <li
                    key={skill}
                    className="border-2 border-line bg-washi px-2 py-1 text-sm text-ink-soft"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </div>
          </Section>
        ))}
      </div>
    </article>
  )
}
