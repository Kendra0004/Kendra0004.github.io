import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  defaultSettings,
  loadSettings,
  saveSettings,
  STORAGE_KEY,
  updateSettings,
  settingsStore,
} from './settings'

describe('settings persistence', () => {
  beforeEach(() => {
    localStorage.clear()
    settingsStore.set(defaultSettings)
  })

  it('returns defaults when nothing is stored', () => {
    expect(loadSettings()).toEqual(defaultSettings)
  })

  it('returns defaults on corrupt storage', () => {
    const storage = { getItem: () => '{not json' }
    expect(loadSettings(storage)).toEqual(defaultSettings)
  })

  it('merges stored values over defaults', () => {
    const storage = { getItem: () => JSON.stringify({ muted: true, masterVolume: 0.3 }) }
    const loaded = loadSettings(storage)
    expect(loaded.muted).toBe(true)
    expect(loaded.masterVolume).toBe(0.3)
    expect(loaded.musicEnabled).toBe(defaultSettings.musicEnabled)
  })

  it('round-trips through localStorage', () => {
    saveSettings({ ...defaultSettings, musicEnabled: false })
    expect(loadSettings().musicEnabled).toBe(false)
    expect(localStorage.getItem(STORAGE_KEY)).toContain('musicEnabled')
  })

  it('updateSettings persists changes', () => {
    updateSettings({ muted: true })
    expect(loadSettings().muted).toBe(true)
    expect(settingsStore.get().muted).toBe(true)
  })

  it('never throws when storage is unavailable', () => {
    const failing = {
      setItem: () => {
        throw new Error('quota')
      },
    }
    expect(() => saveSettings(defaultSettings, failing)).not.toThrow()
  })

  it('ignores unknown stored keys', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const storage = { getItem: () => JSON.stringify({ evil: true }) }
    expect(loadSettings(storage)).toEqual(defaultSettings)
    spy.mockRestore()
  })
})
