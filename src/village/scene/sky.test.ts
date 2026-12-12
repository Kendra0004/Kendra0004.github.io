import { describe, expect, it } from 'vitest'
import * as environment from './VillageEnvironment'
import { drawBackground } from '../render/background'
import type { Camera } from '../world/types'
import type { View } from '../render/camera'

/**
 * Phase 3.6 cloud removal: no cloud meshes, no cloud sprites, no cloud
 * drawing left in the 2D fallback background. The sky shader, sun glow,
 * mountain layers and horizon stay exactly as they were.
 */

/** Records every colour the backdrop painter uses. */
function recordingCtx() {
  const colors: string[] = []
  let fillStyle = ''
  const ctx = {
    set fillStyle(value: string) {
      fillStyle = value
      colors.push(value)
    },
    get fillStyle() {
      return fillStyle
    },
    fillRect: () => {},
    createLinearGradient: () => ({
      addColorStop: (_offset: number, color: string) => {
        colors.push(color)
      },
    }),
  }
  return { ctx: ctx as unknown as CanvasRenderingContext2D, colors }
}

describe('clouds are gone', () => {
  it('the 3D environment exports only the SkyDome — no Clouds component', () => {
    expect(Object.keys(environment).sort()).toEqual(['SkyDome'])
  })

  it('the 2D fallback backdrop draws no cloud shapes (any season)', () => {
    for (const season of ['spring', 'summer', 'autumn', 'winter'] as const) {
      void season // backdrop is season-independent by design; loop documents the contract
      const { ctx, colors } = recordingCtx()
      drawBackground(
        ctx,
        { x: 0, y: 0 } as Camera,
        1,
        { w: 1280, h: 720 } as View,
        { w: 72, h: 48 },
      )
      for (const cloudTone of ['#fff8f4', '#f6dfe4']) {
        expect(colors).not.toContain(cloudTone)
      }
      // The sky, sun and mountains are still painted.
      expect(colors).toContain('#f0b7c7')
      expect(colors).toContain('#ffe9b0')
      expect(colors).toContain('#d9b6c9')
      expect(colors).toContain('#a9a4cd')
    }
  })
})
