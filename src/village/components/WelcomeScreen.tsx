import { useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'

/**
 * Full-screen "Welcome to Hoshimura" overlay (Phase 4).
 *
 * Contract:
 *  - warm pink, blossom-petal motion (CSS keyframes, disabled under
 *    prefers-reduced-motion),
 *  - NO fake percentage: the state is either "still arriving" or
 *    "ready" — a small animated blossom is the only indicator,
 *  - waits for the real asset load (drei/THREE loading manager: once
 *    anything was registered, it must finish; errors still complete
 *    the manager, so a failed GLB never wedges the screen), with a
 *    700 ms minimum so the greeting can actually be read and a 10 s
 *    hard timeout so it can NEVER stick (WebGL fallback, dead CDN,
 *    anything),
 *  - fades out (600 ms) then unmounts; mounted ONCE at page level, so
 *    opening/closing a content panel never re-shows it.
 */

const MIN_VISIBLE_MS = 700
const HARD_TIMEOUT_MS = 10_000
/** If nothing ever registered with the loader by this point (e.g. the
 *  WebGL fallback, which loads no GLBs), don't wait for a load that
 *  will never come. */
const NO_LOAD_GRACE_MS = 1400

type Phase = 'visible' | 'fading' | 'gone'

const PETALS = [
  { left: '8%', delay: '0s', dur: '7s', size: 14 },
  { left: '22%', delay: '1.4s', dur: '8.5s', size: 10 },
  { left: '38%', delay: '3s', dur: '6.5s', size: 16 },
  { left: '55%', delay: '0.8s', dur: '9s', size: 11 },
  { left: '70%', delay: '2.2s', dur: '7.5s', size: 15 },
  { left: '86%', delay: '4s', dur: '8s', size: 12 },
]

export function WelcomeScreen() {
  const { active, progress, total } = useProgress()
  const [phase, setPhase] = useState<Phase>('visible')
  const mountedAt = useRef(0)
  const seenLoad = useRef(false)

  /* Remember when the greeting started (impure clock, effects only). */
  useEffect(() => {
    if (mountedAt.current === 0) mountedAt.current = performance.now()
  }, [])

  /* Track whether anything ever registered with the loader. */
  useEffect(() => {
    if (active || total > 0) seenLoad.current = true
  }, [active, total])

  /* Decide when the village is ready to be seen. */
  useEffect(() => {
    if (phase !== 'visible') return
    const check = () => {
      if (mountedAt.current === 0) mountedAt.current = performance.now()
      const elapsed = performance.now() - mountedAt.current
      if (elapsed < MIN_VISIBLE_MS) return
      const loadDone = seenLoad.current && !active && progress >= 100
      const nothingToLoad = !seenLoad.current && elapsed >= NO_LOAD_GRACE_MS
      const timedOut = elapsed >= HARD_TIMEOUT_MS
      if (loadDone || nothingToLoad || timedOut) setPhase('fading')
    }
    const id = window.setInterval(check, 120)
    check()
    return () => window.clearInterval(id)
  }, [phase, active, progress])

  /* Finish the fade, then unmount for good. */
  useEffect(() => {
    if (phase !== 'fading') return
    const id = window.setTimeout(() => setPhase('gone'), 650)
    return () => window.clearTimeout(id)
  }, [phase])

  if (phase === 'gone') return null

  return (
    <div
      data-testid="welcome-screen"
      data-state={phase}
      role="status"
      aria-label="Welcome to Hoshimura"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden transition-opacity duration-[600ms] ${
        phase === 'fading' ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'linear-gradient(180deg, #f7d3e0 0%, #f9dde6 45%, #fce9ee 100%)',
      }}
    >
      <style>{`
        @keyframes welcome-petal-fall {
          0% { transform: translate3d(0, -12vh, 0) rotate(0deg); opacity: 0; }
          10% { opacity: 0.9; }
          90% { opacity: 0.7; }
          100% { transform: translate3d(6vw, 112vh, 0) rotate(320deg); opacity: 0; }
        }
        @keyframes welcome-bloom {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.12); }
        }
        @media (prefers-reduced-motion: reduce) {
          .welcome-petal, .welcome-bloom { animation: none !important; }
        }
      `}</style>

      {/* Falling blossom petals */}
      {PETALS.map((p, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="welcome-petal absolute top-0 block rounded-[60%_40%_60%_40%]"
          style={{
            left: p.left,
            width: p.size,
            height: p.size * 0.72,
            background: i % 2 ? '#f3aec6' : '#f8c6d4',
            animation: `welcome-petal-fall ${p.dur} linear ${p.delay} infinite`,
          }}
        />
      ))}

      <div className="relative flex flex-col items-center px-6 text-center">
        {/* Blossom mark (animated only when motion is allowed) */}
        <span
          aria-hidden="true"
          className="welcome-bloom mb-5 block"
          style={{ animation: 'welcome-bloom 2.6s ease-in-out infinite' }}
        >
          <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse
                key={a}
                cx="28"
                cy="16"
                rx="8"
                ry="12"
                fill="#f3aec6"
                transform={`rotate(${a} 28 28)`}
              />
            ))}
            <circle cx="28" cy="28" r="6" fill="#f6e27a" />
          </svg>
        </span>

        <h1
          className="text-3xl font-bold tracking-wide text-[#7a4a58] sm:text-5xl"
          style={{ fontFamily: 'inherit' }}
        >
          Welcome to Hoshimura
        </h1>
        <p className="mt-3 max-w-md text-sm text-[#9a6b78] sm:text-base">
          A small village in the hills — six doors, six stories.
          The cherry blossoms are out.
        </p>

        {/* Animated arrival indicator — deliberately NOT a percentage. */}
        <span
          aria-hidden="true"
          className="welcome-bloom mt-6 block h-2.5 w-2.5 rounded-full bg-[#e78ba6]"
          style={{ animation: 'welcome-bloom 1.3s ease-in-out infinite' }}
        />
        <span className="sr-only" aria-live="polite">
          Loading the village…
        </span>
      </div>
    </div>
  )
}
