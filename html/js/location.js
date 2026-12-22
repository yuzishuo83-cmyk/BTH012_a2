export class Location {
  constructor ({
    x,
    y,
    name = 'Unknown place',
    description = '',
    kind = 'floor',
    walkable = true,
    graphic = '·'
  } = {}) {
    this.x = x
    this.y = y
    this.name = name
    this.description = description
    this.kind = kind
    this.walkable = walkable
    this.graphic = graphic
    this.items = []
    this.hazards = []
    this.visited = false
  }

  addItem (item) {
    this.items.push(item)
    return item
  }

  removeItem (itemId) {
    const index = this.items.findIndex(item => item.id === itemId)
    if (index === -1) return null
    return this.items.splice(index, 1)[0]
  }

  findItem (nameOrId) {
    const query = String(nameOrId || '').toLowerCase()
    if (!query) return null

    return this.items.find(item => {
      const id = item.id.toLowerCase()
      const name = item.name.toLowerCase()
      return id === query || name === query || name.includes(query) || id.includes(query)
    }) || null
  }

  addHazard (hazard) {
    this.hazards.push(hazard)
    return hazard
  }

  enter (player, context = {}) {
    this.visited = true
    const results = []

    for (const hazard of [...this.hazards]) {
      if (hazard.active === false) continue
      if (hazard.oneShot && hazard.triggered) continue

      const result = hazard.trigger(player, { ...context, location: this })
      if (result) results.push(result)
    }

    return results
  }
}
