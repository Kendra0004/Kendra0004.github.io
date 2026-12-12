import { portfolio, timeline } from '../../content'
import { PageHeader } from '../../ui/PageHeader'
import { Section } from '../../ui/Section'
import { ResumeDownload } from '../components/ResumeDownload'
import { TimelineList } from '../components/TimelineList'

export function ResumePage({ showDownload = true }: { showDownload?: boolean }) {
  const { profile } = portfolio

  return (
    <article>
      <PageHeader
        title="Résumé"
        lede="Career history at a glance — the same data that powers the village."
      />

      {showDownload ? (
        <Section>
          <ResumeDownload />
        </Section>
      ) : null}

      <Section title="Summary">
        <p className="max-w-2xl">{profile.summary}</p>
      </Section>

      <Section title="Career timeline">
        <TimelineList entries={timeline} />
      </Section>
    </article>
  )
}
