import { useState, type FormEvent } from 'react'
import { Send, Mail, AlertTriangle, CheckCircle2, Mailbox } from 'lucide-react'
import {
  CONTACT_ENDPOINT,
  gmailComposeUrl,
  validateContact,
  type FieldErrors,
} from './contactValidation'

/**
 * Contact form with real validation and honest delivery feedback.
 *
 * Delivery has two honest paths, never a simulated success:
 *  - VITE_CONTACT_ENDPOINT set → POST JSON to a form service,
 *  - otherwise → open the visitor's Gmail compose pre-filled with the
 *    message (To: the owner's address from src/content/social.ts).
 *    The status says "opened", never "sent" — the visitor still
 *    presses Send in Gmail (spec: never simulate message delivery).
 */

type Status =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'delivered' }
  | { kind: 'opened' }
  | { kind: 'unconfigured' }
  | { kind: 'failed'; detail: string }

export function ContactForm({ emailFallback }: { emailFallback: string | null }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fieldErrors = validateContact({ name, email, message })
    setErrors(fieldErrors)
    if (Object.keys(fieldErrors).length > 0) return

    if (!CONTACT_ENDPOINT) {
      if (emailFallback) {
        // Option A: hand the message to the visitor's own Gmail,
        // pre-filled. Fields stay filled so a blocked popup can be
        // retried with another click.
        window.open(
          gmailComposeUrl({
            to: emailFallback,
            name: name.trim(),
            email: email.trim(),
            message: message.trim(),
          }),
          '_blank',
          'noopener',
        )
        setStatus({ kind: 'opened' })
        return
      }
      setStatus({ kind: 'unconfigured' })
      return
    }

    setStatus({ kind: 'submitting' })
    try {
      const response = await fetch(CONTACT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), message: message.trim() }),
      })
      if (!response.ok) throw new Error(`Server responded ${response.status}`)
      setStatus({ kind: 'delivered' })
      setName('')
      setEmail('')
      setMessage('')
    } catch (error) {
      setStatus({
        kind: 'failed',
        detail: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="panel-pixel max-w-xl space-y-4 p-5">
      <div>
        <label htmlFor="contact-name" className="mb-1 block text-sm font-semibold text-ink">
          Name
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'contact-name-error' : undefined}
          className="w-full border-2 border-ink bg-paper px-3 py-2 text-sm text-ink"
        />
        {errors.name ? (
          <p id="contact-name-error" role="alert" className="mt-1 text-sm text-danger">
            {errors.name}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="contact-email" className="mb-1 block text-sm font-semibold text-ink">
          Email
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'contact-email-error' : undefined}
          className="w-full border-2 border-ink bg-paper px-3 py-2 text-sm text-ink"
        />
        {errors.email ? (
          <p id="contact-email-error" role="alert" className="mt-1 text-sm text-danger">
            {errors.email}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="contact-message" className="mb-1 block text-sm font-semibold text-ink">
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? 'contact-message-error' : undefined}
          className="w-full border-2 border-ink bg-paper px-3 py-2 text-sm text-ink"
        />
        {errors.message ? (
          <p id="contact-message-error" role="alert" className="mt-1 text-sm text-danger">
            {errors.message}
          </p>
        ) : null}
      </div>

      <button type="submit" className="btn-pixel btn-pixel--primary" disabled={status.kind === 'submitting'}>
        {CONTACT_ENDPOINT ? <Send size={14} aria-hidden="true" /> : <Mail size={14} aria-hidden="true" />}
        {status.kind === 'submitting'
          ? 'Sending…'
          : CONTACT_ENDPOINT
            ? 'Send message'
            : 'Email Me'}
      </button>

      {status.kind === 'opened' ? (
        <div role="status" className="flex items-start gap-2 border-2 border-moss bg-moss/10 p-3 text-sm text-ink">
          <Mailbox size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            Gmail compose opened in a new tab — press <strong>Send</strong> there to
            deliver your message. If no tab opened, email{' '}
            <a href={`mailto:${emailFallback}`}>{emailFallback}</a> directly.
          </span>
        </div>
      ) : null}

      {status.kind === 'delivered' ? (
        <p role="status" className="flex items-center gap-2 text-sm text-moss-deep">
          <CheckCircle2 size={16} aria-hidden="true" />
          Message sent — thank you.
        </p>
      ) : null}

      {status.kind === 'unconfigured' ? (
        <div role="status" className="flex items-start gap-2 border-2 border-lantern bg-lantern/10 p-3 text-sm text-ink">
          <Mailbox size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            The contact form is not connected to a mail service yet, so nothing was sent.
            {emailFallback ? (
              <>
                {' '}
                Please email <a href={`mailto:${emailFallback}`}>{emailFallback}</a> directly.
              </>
            ) : null}
          </span>
        </div>
      ) : null}

      {status.kind === 'failed' ? (
        <p role="alert" className="flex items-center gap-2 border-2 border-danger bg-danger/10 p-3 text-sm text-ink">
          <AlertTriangle size={16} aria-hidden="true" />
          Sending failed ({status.detail}). Please try again or email directly.
        </p>
      ) : null}
    </form>
  )
}
