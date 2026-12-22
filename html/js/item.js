export class Item {
  constructor ({ id, name, description = '', graphic = '?' } = {}) {
    if (!id || !name) throw new Error('An item needs an id and a name')
    this.id = id
    this.name = name
    this.description = description
    this.graphic = graphic
    this.actions = new Map()
  }

  addAction (actionName, action) {
    this.actions.set(actionName, action)
    return this
  }

  hasAction (actionName) {
    return this.actions.has(actionName)
  }

  use (actionName = 'use', player, game) {
    const action = this.actions.get(actionName)

    if (!action) {
      return {
        ok: false,
        consume: false,
        message: `The ${this.name} cannot be used that way.`
      }
    }

    return action(player, game, this)
  }
}

export function createItemById (id) {
  switch (id) {
    case 'potion':
      return createPotion()
    case 'key':
      return createKey()
    case 'gem':
      return createGem()
    default:
      return null
  }
}

export function createPotion () {
  return new Item({
    id: 'potion',
    name: 'health potion',
    description: 'A red bottle that restores 30 health.',
    graphic: '🧪'
  }).addAction('use', player => {
    if (player.hp >= player.maxHp) {
      return {
        ok: false,
        consume: false,
        message: 'Your health is already full, so you save the potion.'
      }
    }

    const before = player.hp
    player.heal(30)
    const healed = player.hp - before

    return {
      ok: true,
      consume: true,
      healed,
      message: `You drink the health potion and recover ${healed} HP.`
    }
  })
}

export function createKey () {
  return new Item({
    id: 'key',
    name: 'Key of Exit',
    description: 'A heavy iron key marked with an exit symbol.',
    graphic: '🗝️'
  }).addAction('use', () => ({
    ok: true,
    consume: false,
    message: 'The Key of Exit will unlock the gate when you reach it.'
  }))
}

export function createGem () {
  return new Item({
    id: 'gem',
    name: 'Mythical Gem',
    description: 'The glowing treasure hidden in the dungeon.',
    graphic: '💎'
  }).addAction('use', () => ({
    ok: true,
    consume: false,
    message: 'The Mythical Gem shines brightly. Bring it to the exit!'
  }))
}
