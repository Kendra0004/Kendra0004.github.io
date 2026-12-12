import { GitBranch, Link as LinkIcon, Mail, Globe } from 'lucide-react'
import type { SocialKind } from '../../content/types'
import { portfolio } from '../../content'
import { PageHeader } from '../../ui/PageHeader'
import { Section } from '../../ui/Section'
import { PlaceholderBadge } from '../../ui/PlaceholderBadge'
import { ContactForm } from '../components/ContactForm'
import { ResumeDownload } from '../components/ResumeDownload'

const kindIcon: Record<SocialKind, typeof GitBranch> = {
  github: GitBranch,
  linkedin: LinkIcon,
  email: Mail,
  web: Globe,
  other: Globe,
}

export function ContactPage() {
  const { social } = portfolio
  const email = social.find((link) => link.kind === 'email')?.url.replace('mailto:', '') ?? null

  return (
    <article>
      <PageHeader title="Contact" lede="Get in touch — or grab the résumé first." />

      <Section title="Direct links">
        <ul className="flex flex-wrap gap-3">
          {social.map((link) => {
            const Icon = kindIcon[link.kind]
            const href = link.kind === 'email' && !link.url.startsWith('mailto:') ? `mailto:${link.url}` : link.url
            return (
              <li key={link.id} className="flex items-center gap-2">
                <a href={href} target={link.kind === 'email' ? undefined : '_blank'} rel="noopener noreferrer" className="btn-pixel">
                  <Icon size={14} aria-hidden="true" />
                  {link.label}
                </a>
                <PlaceholderBadge status={link.contentStatus} />
              </li>
            )
          })}
        </ul>
      </Section>

      <Section title="Résumé">
        <ResumeDownload />
      </Section>

      <Section title="Message">
        <ContactForm emailFallback={email} />
      </Section>
    </article>
  )
}
