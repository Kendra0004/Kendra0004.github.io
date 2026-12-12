import { portfolio } from '../../content'
import { PageHeader } from '../../ui/PageHeader'
import { Section } from '../../ui/Section'
import { ProjectCard } from '../components/ProjectCard'

export function ProjectsPage() {
  const { projects } = portfolio
  const featured = projects.filter((p) => p.featured)
  const rest = projects.filter((p) => !p.featured)

  return (
    <article>
      <PageHeader
        title="Projects"
        lede="Selected work — detailed pages with stacks, architecture and links."
      />

      {featured.length > 0 ? (
        <Section title="Featured">
          <div className="grid gap-6 md:grid-cols-2">
            {featured.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        </Section>
      ) : null}

      {rest.length > 0 ? (
        <Section title="More projects">
          <div className="grid gap-6 md:grid-cols-2">
            {rest.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        </Section>
      ) : null}

      {projects.length === 0 ? (
        <p className="text-ink-soft">No projects recorded yet — owner input required.</p>
      ) : null}
    </article>
  )
}
