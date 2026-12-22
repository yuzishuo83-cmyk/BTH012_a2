export class Player {
  constructor ({ name = 'Explorer', x = 0, y = 0, maxHp = 100, hp } = {}) {
    this.name = name
    this.x = x
    this.y = y
    this.maxHp = maxHp
    this.hp = hp ?? maxHp
    this.inventory = []
  }

  moveTo (x, y) {
    this.x = x
    this.y = y
  }

  pickUp (item) {
    if (!item) return false
    this.inventory.push(item)
    return true
  }

  dropItem (nameOrId) {
    const item = this.findItem(nameOrId)
    if (!item) return null

    const index = this.inventory.indexOf(item)
    this.inventory.splice(index, 1)
    return item
  }

  findItem (nameOrId) {
    const query = String(nameOrId || '').toLowerCase()
    if (!query) return null

    return this.inventory.find(item => {
      const id = item.id.toLowerCase()
      const name = item.name.toLowerCase()
      return id === query || name === query || name.includes(query) || id.includes(query)
    }) || null
  }

  hasItem (nameOrId) {
    return Boolean(this.findItem(nameOrId))
  }

  useItem (nameOrId, actionName = 'use', game) {
    const item = this.findItem(nameOrId)

    if (!item) {
      return {
        ok: false,
        consume: false,
        message: `You do not have ${nameOrId}.`
      }
    }

    const result = item.use(actionName, this, game)

    if (result?.ok && result.consume) {
      this.dropItem(item.id)
    }

    return result
  }

  takeDamage (amount) {
    this.hp = Math.max(0, this.hp - amount)
    return this.hp
  }

  heal (amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount)
    return this.hp
  }

  isAlive () {
    return this.hp > 0
  }
}
