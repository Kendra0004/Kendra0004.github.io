import { createStore, useStore } from './store'

/**
 * User settings, persisted to localStorage.
 * Only preferences are stored — no personal or sensitive data.
 */

export const STORAGE_KEY = 'hoshimura.settings.v1'

export interface Settings {
  /** Volume 0..1 */
  masterVolume: number
  musicVolume: number
  effectsVolume: number
  muted: boolean
  musicEnabled: boolean
  /** Reduced motion: 'auto' follows the system preference. */
  reducedMotionOverride: 'auto' | 'on' | 'off'
  /** Environmental clock: 'auto' progresses, otherwise fixed phase index. */
  timeMode: 'auto' | 'paused'
  /** Weather preference — 'auto' lets the village pick. */
  weatherPreference: 'auto' | 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'windy'
}

export const defaultSettings: Settings = {
  masterVolume: 0.8,
  musicVolume: 0.6,
  effectsVolume: 0.8,
  muted: false,
  musicEnabled: true,
  reducedMotionOverride: 'auto',
  timeMode: 'auto',
  weatherPreference: 'auto',
}

export function loadSettings(storage: Pick<Storage, 'getItem'> = localStorage): Settings {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return defaultSettings
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return defaultSettings
    const source = parsed as Record<string, unknown>
    const result: Settings = { ...defaultSettings }

    // Whitelist: only known primitive keys survive, unknown keys are dropped.
    for (const key of Object.keys(defaultSettings) as (keyof Settings)[]) {
      const value = source[key]
      if (typeof value === typeof defaultSettings[key]) {
        ;(result as unknown as Record<string, unknown>)[key] = value
      }
    }

    // Enum fields must hold an allowed value.
    if (!['auto', 'on', 'off'].includes(result.reducedMotionOverride)) {
      result.reducedMotionOverride = defaultSettings.reducedMotionOverride
    }
    if (!['auto', 'paused'].includes(result.timeMode)) {
      result.timeMode = defaultSettings.timeMode
    }
    if (
      !['auto', 'sunny', 'cloudy', 'rainy', 'snowy', 'windy'].includes(result.weatherPreference)
    ) {
      result.weatherPreference = defaultSettings.weatherPreference
    }
    // Numeric volumes stay within 0..1.
    result.masterVolume = clamp01(result.masterVolume)
    result.musicVolume = clamp01(result.musicVolume)
    result.effectsVolume = clamp01(result.effectsVolume)

    return result
  } catch {
    return defaultSettings
  }
}

function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}

export function saveSettings(
  settings: Settings,
  storage: Pick<Storage, 'setItem'> = localStorage,
): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    /* storage full or unavailable — settings persist for this session only */
  }
}

export const settingsStore = createStore<Settings>(loadSettings())

export function useSettings(): Settings {
  return useStore(settingsStore)
}

export function updateSettings(patch: Partial<Settings>): void {
  settingsStore.set(patch)
  saveSettings(settingsStore.get())
}
