import { Link, useParams } from 'react-router-dom'
import { GitBranch, ExternalLink, FileText, ArrowLeft } from 'lucide-react'
import { getProject } from '../../content'
import { usePageMeta } from '../../lib/usePageMeta'
import { PageHeader } from '../../ui/PageHeader'
import { Section } from '../../ui/Section'
import { PlaceholderBadge } from '../../ui/PlaceholderBadge'

const statusLabels = {
  concept: 'Concept',
  'in-progress': 'In progress',
  complete: 'Complete',
} as const

export function ProjectDetailPage() {
  const { slug = '' } = useParams()
  const project = getProject(slug)
  usePageMeta(window.location.pathname, project ? `${project.name} — Hoshimura` : undefined)

  if (!project) {
    return (
      <article>
        <PageHeader title="Project not found" />
        <p className="mb-6 text-ink-soft">No project matches “{slug}”.</p>
        <Link to="/projects" className="btn-pixel">
          <ArrowLeft size={14} aria-hidden="true" />
          All projects
        </Link>
      </article>
    )
  }

  return (
    <article>
      <Link to="/projects" className="btn-pixel mb-6">
        <ArrowLeft size={14} aria-hidden="true" />
        All projects
      </Link>

      <PageHeader title={project.name} lede={project.tagline} />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <span className="border-2 border-line bg-washi px-2 py-1 text-xs uppercase tracking-wide text-ink-soft">
          {statusLabels[project.status]}
        </span>
        <PlaceholderBadge status={project.contentStatus} />
      </div>

      <Section>
        <p className="max-w-2xl">{project.description}</p>
      </Section>

      {project.screenshots.length > 0 ? (
        <Section title="Screenshots">
          <div className="grid gap-4 md:grid-cols-2">
            {project.screenshots.map((src) => (
              <img
                key={src}
                src={src}
                alt={`${project.name} screenshot`}
                loading="lazy"
                className="border-2 border-ink bg-washi"
              />
            ))}
          </div>
        </Section>
      ) : null}

      <div className="grid gap-8 md:grid-cols-2">
        <Section title="Technology stack">
          <ul className="flex flex-wrap gap-2">
            {project.stack.map((tech) => (
              <li key={tech} className="border-2 border-line bg-washi px-2 py-1 text-sm text-ink-soft">
                {tech}
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Highlights">
          <ul className="list-inside list-disc space-y-1 text-sm text-ink-soft">
            {project.highlights.map((highlight) => (
              <li key={highlight}>{highlight}</li>
            ))}
          </ul>
        </Section>
      </div>

      {project.architectureNotes ? (
        <Section title="Architecture">
          <p className="max-w-2xl text-sm text-ink-soft">{project.architectureNotes}</p>
        </Section>
      ) : null}

      <Section title="Links">
        <div className="flex flex-wrap gap-3">
          {project.repositoryUrl ? (
            <a href={project.repositoryUrl} target="_blank" rel="noopener noreferrer" className="btn-pixel">
              <GitBranch size={14} aria-hidden="true" />
              Repository
            </a>
          ) : null}
          {project.documentationUrl ? (
            <a href={project.documentationUrl} target="_blank" rel="noopener noreferrer" className="btn-pixel">
              <FileText size={14} aria-hidden="true" />
              Documentation
            </a>
          ) : null}
          {project.demoUrl ? (
            <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className="btn-pixel">
              <ExternalLink size={14} aria-hidden="true" />
              Demo
            </a>
          ) : null}
          {!project.repositoryUrl && !project.documentationUrl && !project.demoUrl ? (
            <p className="text-sm text-ink-soft">No links supplied yet — owner input required.</p>
          ) : null}
        </div>
      </Section>
    </article>
  )
}
