/**
 * Contact form validation and delivery endpoint.
 * Kept out of the component file so tests import pure functions and
 * fast-refresh stays reliable.
 */

/** POST endpoint for real delivery; unset means "not configured". */
export const CONTACT_ENDPOINT: string | undefined = import.meta.env.VITE_CONTACT_ENDPOINT

export interface ContactInput {
  name: string
  email: string
  message: string
}

export interface FieldErrors {
  name?: string
  email?: string
  message?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Gmail compose URL (Option A delivery): opens the visitor's Gmail
 * with the message pre-filled. No third party, no keys, no fake
 * success — the visitor presses Send in their own compose window and
 * Gmail delivers it to the address in `to` (from src/content/social.ts).
 */
export function gmailComposeUrl(input: ContactInput & { to: string }): string {
  const body = `Name: ${input.name.trim()}\nEmail: ${input.email.trim()}\n\n${input.message.trim()}`
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: input.to.trim(),
    su: 'Website contact',
    body,
  })
  return `https://mail.google.com/mail/?${params.toString()}`
}

export function validateContact(input: ContactInput): FieldErrors {
  const errors: FieldErrors = {}
  if (!input.name.trim()) errors.name = 'Please enter your name.'
  if (!input.email.trim()) errors.email = 'Please enter your email address.'
  else if (!EMAIL_RE.test(input.email.trim())) errors.email = 'Please enter a valid email address.'
  if (!input.message.trim()) errors.message = 'Please enter a message.'
  else if (input.message.trim().length < 10) {
    errors.message = 'Message should be at least 10 characters.'
  }
  return errors
}
