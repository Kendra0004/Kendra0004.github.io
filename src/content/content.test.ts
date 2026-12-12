import { describe, expect, it } from 'vitest'
import { portfolio, timeline, getProject } from './index'

describe('portfolio content', () => {
  it('exposes every collection', () => {
    expect(portfolio.profile).toBeDefined()
    expect(Array.isArray(portfolio.education)).toBe(true)
    expect(Array.isArray(portfolio.employment)).toBe(true)
    expect(Array.isArray(portfolio.projects)).toBe(true)
    expect(Array.isArray(portfolio.skills)).toBe(true)
    expect(Array.isArray(portfolio.certifications)).toBe(true)
    expect(Array.isArray(portfolio.social)).toBe(true)
  })

  it('contains both IT degrees required by the brief', () => {
    const degrees = portfolio.education.map((e) => `${e.degree} ${e.field}`)
    expect(degrees).toContain('Master of Science Information Technology')
    expect(degrees).toContain('Bachelor of Science Information Technology')
  })

  it('has unique record ids', () => {
    const ids = [
      ...portfolio.education.map((e) => e.id),
      ...portfolio.employment.map((e) => e.id),
      ...portfolio.certifications.map((c) => c.id),
      ...portfolio.social.map((s) => s.id),
    ]
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('has unique project slugs', () => {
    const slugs = portfolio.projects.map((p) => p.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
  })

  it('ships EITOP as a featured project with a repository link', () => {
    const eitop = getProject('eitop')
    expect(eitop).toBeDefined()
    expect(eitop?.featured).toBe(true)
    expect(eitop?.contentStatus).toBe('confirmed')
    expect(eitop?.repositoryUrl).toMatch(/^https:\/\/github\.com\//)
  })

  it('returns undefined for unknown slugs', () => {
    expect(getProject('does-not-exist')).toBeUndefined()
  })
})

describe('derived timeline', () => {
  it('is built from the other collections, newest first', () => {
    expect(timeline.length).toBe(
      portfolio.education.length + portfolio.employment.length + portfolio.certifications.length,
    )
    const dates = timeline.map((entry) => entry.date)
    expect([...dates].sort().reverse()).toEqual(dates)
  })

  it('marks ongoing employment as current', () => {
    const ongoing = portfolio.employment.filter((job) => job.current)
    for (const job of ongoing) {
      const entry = timeline.find((t) => t.id === `emp-${job.id}`)
      expect(entry?.current).toBe(true)
      expect(job.end).toBeNull()
    }
  })
})
