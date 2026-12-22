import { describe, expect, it } from 'vitest'
import { Location } from '../html/js/location.js'
import { Item } from '../html/js/item.js'
import { Hazard } from '../html/js/hazard.js'
import { Player } from '../html/js/player.js'

describe('Location', () => {
  it('starts with no items and no hazards', () => {
    const location = new Location({ x: 1, y: 2 })
    expect(location.items).toEqual([])
    expect(location.hazards).toEqual([])
    expect(location.visited).toBe(false)
  })

  it('stores an added item and finds it by name', () => {
    const location = new Location({ x: 1, y: 1 })
    const key = new Item({ id: 'key', name: 'Exit Key' })
    location.addItem(key)

    expect(location.findItem('exit key')).toBe(key)
    expect(location.findItem('key')).toBe(key)
  })

  it('removes an item by id and returns it', () => {
    const location = new Location({ x: 1, y: 1 })
    const potion = new Item({ id: 'potion', name: 'Potion' })
    location.addItem(potion)

    expect(location.removeItem('potion')).toBe(potion)
    expect(location.items).toHaveLength(0)
  })

  it('returns null when the item is missing', () => {
    const location = new Location({ x: 1, y: 1 })
    expect(location.findItem('gem')).toBeNull()
    expect(location.removeItem('gem')).toBeNull()
  })

  it('triggers every active hazard when the player enters', () => {
    const location = new Location({ x: 1, y: 1 })
    const hazard = new Hazard({ id: 'trap', name: 'Trap', damage: 10 })
    const player = new Player({ hp: 100 })
    location.addHazard(hazard)

    const effects = location.enter(player)

    expect(effects).toHaveLength(1)
    expect(player.hp).toBe(90)
    expect(location.visited).toBe(true)
  })
})
