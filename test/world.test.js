import { describe, expect, it } from 'vitest'
import { World } from '../html/js/world.js'

describe('World', () => {
  it('generates a width by height grid of Location objects', () => {
    const world = new World()

    expect(world.width).toBe(9)
    expect(world.height).toBe(9)
    expect(world.grid).toHaveLength(9)
    expect(world.grid[0]).toHaveLength(9)
  })

  it('places the start and exit inside the map', () => {
    const world = new World()

    expect(world.getStart()).not.toBeNull()
    expect(world.getExit().kind).toBe('exit')
  })

  it('populates items and hazards from the map layout', () => {
    const world = new World()
    const all = [...world.cells()]
    const items = all.flatMap(location => location.items)
    const hazards = all.flatMap(location => location.hazards)

    expect(items.some(item => item.id === 'key')).toBe(true)
    expect(items.some(item => item.id === 'gem')).toBe(true)
    expect(items.some(item => item.id === 'potion')).toBe(true)
    expect(hazards.length).toBeGreaterThan(0)
  })

  it('yields every cell through the generator and iterator', () => {
    const world = new World()
    const generated = [...world.cells()]
    const iterated = [...world]

    expect(generated).toHaveLength(81)
    expect(iterated).toHaveLength(81)
    expect(iterated[0]).toBe(generated[0])
  })

  it('returns null outside the map bounds', () => {
    const world = new World()

    expect(world.getLocation(-1, 0)).toBeNull()
    expect(world.getLocation(99, 0)).toBeNull()
    expect(world.canMoveTo(-1, 0)).toBe(false)
  })

  it('blocks movement into walls', () => {
    const world = new World()

    expect(world.getLocation(0, 0).kind).toBe('wall')
    expect(world.canMoveTo(0, 0)).toBe(false)
    expect(world.canMoveTo(1, 1)).toBe(true)
  })

  it('produces the same descriptions for the same seed', () => {
    const first = new World({ seed: 42 })
    const second = new World({ seed: 42 })

    expect(first.getLocation(2, 1).description).toBe(second.getLocation(2, 1).description)
    expect(first.rng()).not.toBe(new World({ seed: 43 }).rng())
  })
})
