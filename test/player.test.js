import { describe, expect, it } from 'vitest'
import { Player } from '../html/js/player.js'
import { createPotion, Item } from '../html/js/item.js'

describe('Player', () => {
  it('starts at the given position with full health and no items', () => {
    const player = new Player({ x: 2, y: 3, maxHp: 80 })

    expect(player.x).toBe(2)
    expect(player.y).toBe(3)
    expect(player.hp).toBe(80)
    expect(player.inventory).toEqual([])
  })

  it('moves to new coordinates', () => {
    const player = new Player({ x: 1, y: 1 })
    player.moveTo(2, 4)

    expect(player.x).toBe(2)
    expect(player.y).toBe(4)
  })

  it('adds and removes inventory items', () => {
    const player = new Player()
    const key = new Item({ id: 'key', name: 'Key' })

    expect(player.pickUp(key)).toBe(true)
    expect(player.inventory).toHaveLength(1)
    expect(player.dropItem('key')).toBe(key)
    expect(player.inventory).toHaveLength(0)
  })

  it('finds items by case-insensitive name', () => {
    const player = new Player()
    player.pickUp(new Item({ id: 'gem', name: 'Mythical Gem' }))

    expect(player.findItem('MYTHICAL')).not.toBeNull()
    expect(player.hasItem('gem')).toBe(true)
  })

  it('uses a registered item action', () => {
    const player = new Player({ hp: 50 })
    player.pickUp(createPotion())

    const result = player.useItem('potion')

    expect(result.ok).toBe(true)
    expect(player.hp).toBe(80)
    expect(player.inventory).toHaveLength(0)
  })

  it('does not consume a potion when health is full', () => {
    const player = new Player({ hp: 100 })
    player.pickUp(createPotion())

    const result = player.useItem('potion')

    expect(result.ok).toBe(false)
    expect(player.inventory).toHaveLength(1)
  })

  it('clamps damage and healing to the health range', () => {
    const player = new Player({ hp: 10, maxHp: 100 })

    player.takeDamage(999)
    expect(player.hp).toBe(0)
    expect(player.isAlive()).toBe(false)

    player.hp = 95
    player.heal(50)
    expect(player.hp).toBe(100)
  })
})
