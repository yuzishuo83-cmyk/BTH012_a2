import { Location } from './location.js'
import { createGem, createKey, createPotion } from './item.js'
import { createHazardById } from './hazard.js'

export const DEFAULT_MAP = [
  '#########',
  '#P..!..E#',
  '#.#.#.#.#',
  '#...M...#',
  '#.#.#.#.#',
  '#..T.K..#',
  '#...G...#',
  '#.......#',
  '#########'
]

export function mulberry32 (seed) {
  let a = seed >>> 0
  return function random () {
    a |= 0
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FLOOR_DESCRIPTIONS = [
  'Cold stone presses against your boots.',
  'Water drips somewhere in the dark.',
  'Your footsteps echo through the corridor.',
  'The air smells of dust and old magic.'
]

export class World {
  constructor ({ width, height, seed = 20261222, map = DEFAULT_MAP } = {}) {
    this.layout = map
    this.seed = seed
    this.rng = mulberry32(seed)
    this.height = height ?? map.length
    this.width = width ?? map[0].length
    this.startPosition = { x: 1, y: 1 }
    this.exitPosition = { x: 1, y: 1 }
    this.grid = []
    this.generate()
  }

  generate () {
    this.grid = []

    for (let y = 0; y < this.height; y++) {
      const row = []
      const line = this.layout[y] || ''

      for (let x = 0; x < this.width; x++) {
        const symbol = line[x] || '#'
        const location = this.createLocation(x, y, symbol)
        this.populate(location, symbol)
        row.push(location)
      }

      this.grid.push(row)
    }

    return this
  }

  createLocation (x, y, symbol) {
    if (symbol === '#') {
      return new Location({
        x,
        y,
        name: 'Stone Wall',
        description: 'A solid wall of wet dungeon stone.',
        kind: 'wall',
        walkable: false,
        graphic: '🧱'
      })
    }

    if (symbol === 'E') {
      this.exitPosition = { x, y }
      return new Location({
        x,
        y,
        name: 'Locked Exit Gate',
        description: 'A heavy gate. It needs the Key of Exit and the Mythical Gem.',
        kind: 'exit',
        graphic: '🚪'
      })
    }

    if (symbol === 'P') {
      this.startPosition = { x, y }
    }

    const description = FLOOR_DESCRIPTIONS[
      Math.floor(this.rng() * FLOOR_DESCRIPTIONS.length)
    ]

    return new Location({
      x,
      y,
      name: 'Dungeon Floor',
      description,
      kind: 'floor',
      graphic: '·'
    })
  }

  populate (location, symbol) {
    if (symbol === '!') location.addItem(createPotion())
    if (symbol === 'K') location.addItem(createKey())
    if (symbol === 'G') location.addItem(createGem())
    if (symbol === 'M') location.addHazard(createHazardById('monster'))
    if (symbol === 'T') location.addHazard(createHazardById('trap'))
  }

  * cells () {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        yield this.grid[y][x]
      }
    }
  }

  [Symbol.iterator] () {
    return this.cells()
  }

  getLocation (x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return null
    return this.grid[y][x]
  }

  canMoveTo (x, y) {
    const location = this.getLocation(x, y)
    return Boolean(location && location.walkable)
  }

  getStart () {
    return this.getLocation(this.startPosition.x, this.startPosition.y)
  }

  getExit () {
    return this.getLocation(this.exitPosition.x, this.exitPosition.y)
  }
}
