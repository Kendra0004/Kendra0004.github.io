import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ContactForm } from './ContactForm'
import { validateContact } from './contactValidation'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('validateContact', () => {
  it('accepts a valid message', () => {
    expect(
      validateContact({ name: 'Ada', email: 'ada@example.com', message: 'Hello, nice site!' }),
    ).toEqual({})
  })

  it('rejects empty fields', () => {
    const errors = validateContact({ name: '', email: '', message: '' })
    expect(errors.name).toBeTruthy()
    expect(errors.email).toBeTruthy()
    expect(errors.message).toBeTruthy()
  })

  it('rejects malformed emails and short messages', () => {
    const errors = validateContact({ name: 'A', email: 'not-an-email', message: 'short' })
    expect(errors.email).toBeTruthy()
    expect(errors.message).toBeTruthy()
  })
})

describe('ContactForm', () => {
  it('shows field errors for an empty submit', async () => {
    const user = userEvent.setup()
    render(<ContactForm emailFallback="owner@example.com" />)

    await user.click(screen.getByRole('button', { name: /email me/i }))

    expect(screen.getAllByRole('alert')).toHaveLength(3)
  })

  it('opens a real Gmail compose with the message instead of faking success', async () => {
    const user = userEvent.setup()
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    render(<ContactForm emailFallback="owner@example.com" />)

    await user.type(screen.getByLabelText('Name'), 'Ada Lovelace')
    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Message'), 'Hello from the village!')
    await user.click(screen.getByRole('button', { name: /email me/i }))

    // The compose URL targets the owner's address with the full message.
    expect(open).toHaveBeenCalledTimes(1)
    const url = String(open.mock.calls[0][0])
    expect(url).toContain('https://mail.google.com/mail/')
    const decoded = decodeURIComponent(url.replace(/\+/g, ' '))
    expect(decoded).toContain('to=owner@example.com')
    expect(decoded).toContain('Name: Ada Lovelace')
    expect(decoded).toContain('Email: ada@example.com')
    expect(decoded).toContain('Hello from the village!')

    // Honest status: "opened", never "sent".
    const status = await screen.findByRole('status')
    expect(status.textContent).toMatch(/gmail compose opened/i)
    expect(screen.queryByText(/message sent/i)).not.toBeInTheDocument()

    open.mockRestore()
  })

  it('still reports honestly when no email address is available', async () => {
    const user = userEvent.setup()
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    render(<ContactForm emailFallback={null} />)

    await user.type(screen.getByLabelText('Name'), 'Ada Lovelace')
    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.type(screen.getByLabelText('Message'), 'Hello from the village!')
    await user.click(screen.getByRole('button', { name: /email me/i }))

    expect(open).not.toHaveBeenCalled()
    const status = await screen.findByRole('status')
    expect(status.textContent).toMatch(/not connected to a mail service/i)
    expect(screen.queryByText(/message sent/i)).not.toBeInTheDocument()

    open.mockRestore()
  })
})
