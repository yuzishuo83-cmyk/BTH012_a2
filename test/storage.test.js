import { describe, expect, it } from 'vitest'
import { Game } from '../html/js/game.js'

function createMemoryStorage () {
  const values = new Map()
  return {
    getItem (key) {
      return values.has(key) ? values.get(key) : null
    },
    setItem (key, value) {
      values.set(key, String(value))
    },
    removeItem (key) {
      values.delete(key)
    }
  }
}

describe('save and load storage port', () => {
  it('saves player progress through the injected storage', () => {
    const storage = createMemoryStorage()
    const game = new Game({ storage })
    game.start()
    game.submitCommand('east')

    const result = game.save()

    expect(result.ok).toBe(true)
    expect(storage.getItem('bth012-a2-save')).toContain('"x":2')
  })

  it('restores position, health and inventory without duplicating picked items', () => {
    const storage = createMemoryStorage()
    const game = new Game({ storage })
    game.start()

    game.submitCommand('east')
    game.submitCommand('east')
    game.submitCommand('east')
    game.submitCommand('take potion')
    game.player.takeDamage(20)
    game.save()

    const restored = new Game({ storage })
    const result = restored.load()

    expect(result.ok).toBe(true)
    expect(restored.state).toBe('PLAYING')
    expect(restored.player.x).toBe(4)
    expect(restored.player.y).toBe(1)
    expect(restored.player.hp).toBe(80)
    expect(restored.player.hasItem('potion')).toBe(true)
    expect(restored.world.getLocation(4, 1).items).toHaveLength(0)
  })

  it('returns a friendly result when no save exists', () => {
    const game = new Game({ storage: createMemoryStorage() })

    const result = game.load()

    expect(result.ok).toBe(false)
    expect(result.message).toContain('No saved game')
  })
})
