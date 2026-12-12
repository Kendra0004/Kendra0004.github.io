import { describe, expect, it } from 'vitest'
import { viewportMetrics, MAX_DPR } from './scale'

describe('viewportMetrics', () => {
  it('keeps the logical frame at the viewport aspect ratio', () => {
    for (const [w, h] of [
      [1920, 1080],
      [1440, 900],
      [1366, 768],
      [1024, 768],
      [768, 1024],
      [390, 844],
    ]) {
      const m = viewportMetrics(w, h)
      expect(m.viewW / m.viewH).toBeCloseTo(w / h, 3)
      expect(m.cssW).toBe(w)
      expect(m.cssH).toBe(h)
    }
  })

  it('anchors pixel-art density at ~270 logical px on the short side', () => {
    expect(viewportMetrics(1920, 1080).viewH).toBeCloseTo(270, 5)
    expect(viewportMetrics(1440, 900).viewH).toBeCloseTo(270, 5)
    expect(viewportMetrics(1024, 768).viewH).toBeCloseTo(270, 5)
    expect(viewportMetrics(768, 1024).viewW).toBeCloseTo(270, 5)
    expect(viewportMetrics(390, 844).viewW).toBeCloseTo(270, 5)
  })

  it('matches the CSS viewport exactly (no letterboxing)', () => {
    const m = viewportMetrics(1280, 720, 1)
    expect(m.backingW).toBe(1280)
    expect(m.backingH).toBe(720)
    expect(m.deviceScale).toBeCloseTo(1280 / m.viewW, 5)
  })

  it('scales the backing store by DPR, capped at MAX_DPR', () => {
    const dpr2 = viewportMetrics(800, 600, 2)
    expect(dpr2.backingW).toBe(1600)
    expect(dpr2.backingH).toBe(1200)

    const dpr3 = viewportMetrics(800, 600, 3)
    expect(dpr3.backingW).toBe(800 * MAX_DPR)

    const dprHalf = viewportMetrics(800, 600, 0.5)
    expect(dprHalf.backingW).toBe(800) // never below 1×
  })

  it('falls back to a safe default for degenerate measurements', () => {
    expect(viewportMetrics(0, 0).viewW).toBe(480)
    expect(viewportMetrics(-10, 500).viewH).toBe(270)
    expect(viewportMetrics(800, 600).deviceScale).toBeGreaterThan(0)
  })
})
