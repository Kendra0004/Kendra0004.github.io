import { portfolio } from '../../content'
import { PageHeader } from '../../ui/PageHeader'
import { Section } from '../../ui/Section'
import { PlaceholderBadge } from '../../ui/PlaceholderBadge'

export function AboutPage() {
  const { profile } = portfolio

  return (
    <article>
      <PageHeader title="About" lede={profile.tagline} />

      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl">{profile.fullName}</h2>
          <PlaceholderBadge status={profile.contentStatus} />
        </div>
        <p className="text-ink-soft">{profile.headline}</p>
      </div>

      <Section title="Introduction">
        <div className="max-w-2xl space-y-4">
          {profile.aboutParagraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </Section>

      <Section title="Professional summary">
        <p className="max-w-2xl">{profile.summary}</p>
      </Section>

      <div className="grid gap-8 md:grid-cols-2">
        <Section title="Interests">
          <ul className="list-inside list-disc space-y-1 text-ink-soft">
            {profile.interests.map((interest) => (
              <li key={interest}>{interest}</li>
            ))}
          </ul>
        </Section>

        <Section title="Career objectives">
          <ul className="list-inside list-disc space-y-1 text-ink-soft">
            {profile.objectives.map((objective) => (
              <li key={objective}>{objective}</li>
            ))}
          </ul>
        </Section>
      </div>
    </article>
  )
}
