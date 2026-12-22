import { describe, expect, it, vi } from 'vitest'
import { Item } from '../html/js/item.js'

describe('Item', () => {
  it('exposes name and description', () => {
    const item = new Item({ id: 'gem', name: 'Mythical Gem', description: 'Shiny' })
    expect(item.name).toBe('Mythical Gem')
    expect(item.description).toBe('Shiny')
  })

  it('stores actions as arrow functions in a map', () => {
    const action = () => ({ ok: true })
    const item = new Item({ id: 'key', name: 'Key' }).addAction('use', action)

    expect(item.hasAction('use')).toBe(true)
    expect(item.actions.get('use')).toBe(action)
  })

  it('runs the registered action with player and game context', () => {
    const action = vi.fn((player, game) => ({ ok: true, player, game }))
    const player = { hp: 100 }
    const game = { state: 'PLAYING' }
    const item = new Item({ id: 'potion', name: 'Potion' }).addAction('use', action)

    const result = item.use('use', player, game)

    expect(action).toHaveBeenCalledWith(player, game, item)
    expect(result.ok).toBe(true)
  })

  it('reports an unknown action without throwing', () => {
    const item = new Item({ id: 'gem', name: 'Gem' })
    const result = item.use('drink', {}, {})

    expect(result.ok).toBe(false)
    expect(result.message).toContain('cannot be used')
  })

  it('keeps private action state closed over the item', () => {
    let uses = 0
    const item = new Item({ id: 'charm', name: 'Charm' }).addAction('use', () => {
      uses += 1
      return { ok: true, uses }
    })

    expect(item.use('use').uses).toBe(1)
    expect(item.use('use').uses).toBe(2)
  })
})
