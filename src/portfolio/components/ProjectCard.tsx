import { Link } from 'react-router-dom'
import type { Project } from '../../content/types'
import { PlaceholderBadge } from '../../ui/PlaceholderBadge'

const statusLabels: Record<Project['status'], string> = {
  concept: 'Concept',
  'in-progress': 'In progress',
  complete: 'Complete',
}

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="panel-pixel flex flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base">
          <Link to={`/projects/${project.slug}`} className="no-underline text-ink hover:text-indigo">
            {project.name}
          </Link>
        </h3>
        <PlaceholderBadge status={project.contentStatus} />
      </div>

      <p className="text-sm text-ink-soft">{project.tagline}</p>

      <ul className="flex flex-wrap gap-2" aria-label="Technology stack">
        {project.stack.map((tech) => (
          <li key={tech} className="border-2 border-line bg-washi px-2 py-0.5 text-xs text-ink-soft">
            {tech}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex items-center justify-between gap-3 pt-2">
        <span className="text-xs uppercase tracking-wide text-ink-soft">
          {statusLabels[project.status]}
        </span>
        <Link to={`/projects/${project.slug}`} className="btn-pixel text-xs">
          Details
        </Link>
      </div>
    </article>
  )
}
