import { World } from './world.js'
import { Player } from './player.js'
import { createItemById } from './item.js'

export const GameState = Object.freeze({
  WELCOME: 'WELCOME',
  PLAYING: 'PLAYING',
  WON: 'WON',
  LOST: 'LOST'
})

const SAVE_KEY = 'bth012-a2-save'

const DIRECTIONS = {
  north: [0, -1],
  south: [0, 1],
  west: [-1, 0],
  east: [1, 0],
  n: [0, -1],
  s: [0, 1],
  w: [-1, 0],
  e: [1, 0]
}

const KEY_COMMANDS = {
  ArrowUp: 'north',
  ArrowDown: 'south',
  ArrowLeft: 'west',
  ArrowRight: 'east',
  w: 'north',
  s: 'south',
  a: 'west',
  d: 'east',
  W: 'north',
  S: 'south',
  A: 'west',
  D: 'east',
  g: 'take',
  G: 'take',
  u: 'use potion',
  U: 'use potion',
  i: 'inventory',
  I: 'inventory'
}

export class Game {
  constructor ({ world, player, storage = null } = {}) {
    this.world = world || new World()
    const start = this.world.getStart()
    this.player = player || new Player({ x: start.x, y: start.y })
    this.storage = storage
    this.state = GameState.WELCOME
    this.messages = []
    this.turn = 0
    this.listeners = new Set()
    this.collectedItems = []
    this.triggeredHazards = []
    this.maxMessages = 40
  }

  start () {
    if (this.state === GameState.WELCOME) {
      this.state = GameState.PLAYING
      this.addMessage('You enter the dungeon. Find the Key of Exit and the Mythical Gem!', 'story')
      this.emit('start')
    }
    return this.getSnapshot()
  }

  subscribe (listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  emit (type = 'update') {
    const snapshot = this.getSnapshot()
    this.listeners.forEach(listener => listener(snapshot, { type }))
  }

  addMessage (text, kind = 'info') {
    this.messages.push({ text, kind, turn: this.turn })
    if (this.messages.length > this.maxMessages) this.messages.shift()
  }

  handleKey (keyOrEvent) {
    const key = typeof keyOrEvent === 'string' ? keyOrEvent : keyOrEvent?.key

    if (key === 'Enter' && this.state === GameState.WELCOME) {
      return this.submitCommand('start')
    }

    const command = KEY_COMMANDS[key]
    if (!command) {
      return { ok: false, message: `No action is bound to ${key}.` }
    }

    if (typeof keyOrEvent?.preventDefault === 'function') {
      keyOrEvent.preventDefault()
    }

    return this.submitCommand(command)
  }

  submitCommand (rawCommand) {
    const text = String(rawCommand || '').trim()

    if (!text) {
      const result = { ok: false, message: 'Please enter a command.' }
      this.emit('invalid-command')
      return result
    }

    if (this.state === GameState.WELCOME) {
      if (text.toLowerCase() === 'start') return this.start()
      const result = { ok: false, message: 'Press Start to begin the adventure.' }
      this.emit('blocked')
      return result
    }

    if (this.state === GameState.WON || this.state === GameState.LOST) {
      if (text.toLowerCase() === 'restart') {
        const result = { ok: true, restart: true, message: 'Restarting the game...' }
        this.emit('restart')
        return result
      }

      const result = { ok: false, message: 'This run is over. Restart to play again.' }
      this.emit('blocked')
      return result
    }

    const result = this.parseAndRun(text)
    this.emit(result.ok ? 'command-ok' : 'command-error')
    return result
  }

  parseAndRun (text) {
    const lower = text.toLowerCase()

    if (lower === 'help') {
      return this.help()
    }

    if (lower === 'inventory' || lower === 'i') {
      return this.showInventory()
    }

    if (lower === 'save') {
      return this.save()
    }

    if (lower === 'load') {
      return this.load()
    }

    if (DIRECTIONS[lower]) {
      const [dx, dy] = DIRECTIONS[lower]
      return this.move(dx, dy)
    }

    const moveMatch = lower.match(/^(?:go|move|walk)\s+(north|south|west|east|n|s|w|e)$/)
    if (moveMatch) {
      const [dx, dy] = DIRECTIONS[moveMatch[1]]
      return this.move(dx, dy)
    }

    const takeMatch = lower.match(/^(?:take|pickup|pick up|grab|g)(?:\s+(.+))?$/)
    if (takeMatch) {
      return this.take(takeMatch[1] || '')
    }

    const useMatch = lower.match(/^use\s+(.+?)(?:\s+(?:on|with)\s+.+)?$/)
    if (useMatch) {
      return this.useItem(useMatch[1], 'use')
    }

    return {
      ok: false,
      message: `I do not understand "${text}". Try go north, take key, use potion or inventory.`
    }
  }

  help () {
    this.addMessage('Commands: arrows/WASD move, G take, U use potion, I inventory, or type go/take/use.', 'help')
    return { ok: true, message: 'Help shown.' }
  }

  move (dx, dy) {
    if (this.state !== GameState.PLAYING) {
      return { ok: false, message: 'The game is not running.' }
    }

    const nextX = this.player.x + dx
    const nextY = this.player.y + dy
    const target = this.world.getLocation(nextX, nextY)

    if (!target || !target.walkable) {
      this.addMessage('A stone wall blocks your way.', 'warning')
      return { ok: false, blocked: true, message: 'You cannot move there.' }
    }

    if (target.kind === 'exit') {
      return this.tryExit(target)
    }

    this.player.moveTo(nextX, nextY)
    this.turn += 1
    this.addMessage(`You move to ${target.name}.`, 'move')
    this.processLocation(target)
    this.checkEndConditions()

    return { ok: this.player.isAlive(), message: target.description }
  }

  tryExit (exitLocation) {
    const hasGem = this.player.hasItem('gem')
    const hasKey = this.player.hasItem('key')

    if (!hasGem || !hasKey) {
      const missing = []
      if (!hasKey) missing.push('the Key of Exit')
      if (!hasGem) missing.push('the Mythical Gem')
      this.addMessage(`The exit is locked. You still need ${missing.join(' and ')}.`, 'warning')
      return { ok: false, locked: true, message: 'The exit is locked.' }
    }

    this.player.moveTo(exitLocation.x, exitLocation.y)
    this.turn += 1
    return this.win('You unlock the gate with the key and escape with the Mythical Gem!')
  }

  take (itemQuery = '') {
    const location = this.world.getLocation(this.player.x, this.player.y)
    const item = itemQuery ? location.findItem(itemQuery) : location.items[0]

    if (!item) {
      this.addMessage('There is nothing like that here to take.', 'warning')
      return { ok: false, message: 'No matching item here.' }
    }

    this.player.pickUp(item)
    location.removeItem(item.id)
    this.collectedItems.push(`${location.x},${location.y}:${item.id}`)

    const special = {
      key: 'You pick up the Key of Exit.',
      gem: 'The Mythical Gem feels warm in your hands.',
      potion: 'You put the health potion in your bag.'
    }
    const message = special[item.id] || `You take the ${item.name}.`
    this.addMessage(message, 'success')

    return { ok: true, item, message }
  }

  useItem (itemQuery, actionName = 'use') {
    const result = this.player.useItem(itemQuery, actionName, this)
    this.addMessage(result.message, result.ok ? 'success' : 'warning')
    return result
  }

  showInventory () {
    if (this.player.inventory.length === 0) {
      this.addMessage('Your bag is empty.', 'info')
      return { ok: true, items: [], message: 'Inventory empty.' }
    }

    const names = this.player.inventory.map(item => item.name).join(', ')
    this.addMessage(`Inventory: ${names}.`, 'info')
    return { ok: true, items: this.player.inventory, message: names }
  }

  processLocation (location) {
    const effects = location.enter(this.player, { game: this })

    for (const effect of effects) {
      this.addMessage(effect.message, 'danger')
    }

    for (const hazard of location.hazards) {
      if (hazard.oneShot && hazard.triggered) {
        this.triggeredHazards.push(`${location.x},${location.y}:${hazard.id}`)
      }
    }
  }

  checkEndConditions () {
    if (!this.player.isAlive()) {
      this.lose('Your health reached zero. The dungeon claims another explorer.')
    }
  }

  win (message) {
    this.state = GameState.WON
    this.addMessage(message, 'win')
    return { ok: true, won: true, message }
  }

  lose (message) {
    this.state = GameState.LOST
    this.addMessage(message, 'lose')
    return { ok: false, lost: true, message }
  }

  save () {
    if (!this.storage) {
      return { ok: false, message: 'Saving is not available.' }
    }

    const data = {
      version: 1,
      turn: this.turn,
      player: {
        x: this.player.x,
        y: this.player.y,
        hp: this.player.hp,
        inventory: this.player.inventory.map(item => item.id)
      },
      collectedItems: this.collectedItems,
      triggeredHazards: this.triggeredHazards
    }

    this.storage.setItem(SAVE_KEY, JSON.stringify(data))
    this.addMessage('Game saved.', 'success')
    return { ok: true, message: 'Game saved.' }
  }

  load () {
    if (!this.storage) {
      return { ok: false, message: 'Loading is not available.' }
    }

    const raw = this.storage.getItem(SAVE_KEY)
    if (!raw) {
      this.addMessage('No saved game was found.', 'warning')
      return { ok: false, message: 'No saved game.' }
    }

    try {
      const data = JSON.parse(raw)
      this.restore(data)
      this.state = GameState.PLAYING
      this.addMessage('Saved game loaded.', 'success')
      return { ok: true, message: 'Game loaded.' }
    } catch {
      this.addMessage('The saved game could not be read.', 'danger')
      return { ok: false, message: 'Invalid save data.' }
    }
  }

  restore (data) {
    this.player.moveTo(data.player.x, data.player.y)
    this.player.hp = data.player.hp
    this.turn = data.turn || 0
    this.collectedItems = data.collectedItems || []
    this.triggeredHazards = data.triggeredHazards || []

    for (const entry of this.collectedItems) {
      const [position, itemId] = entry.split(':')
      const [x, y] = position.split(',').map(Number)
      this.world.getLocation(x, y)?.removeItem(itemId)
    }

    for (const entry of this.triggeredHazards) {
      const [position, hazardId] = entry.split(':')
      const [x, y] = position.split(',').map(Number)
      const location = this.world.getLocation(x, y)
      const hazard = location?.hazards.find(h => h.id === hazardId)
      if (hazard) {
        hazard.triggered = true
        hazard.active = false
      }
    }

    this.player.inventory = (data.player.inventory || [])
      .map(id => createItemById(id))
      .filter(Boolean)
  }

  getSnapshot () {
    const current = this.world.getLocation(this.player.x, this.player.y)
    const hasKey = this.player.hasItem('key')
    const hasGem = this.player.hasItem('gem')

    return {
      state: this.state,
      turn: this.turn,
      player: {
        x: this.player.x,
        y: this.player.y,
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        alive: this.player.isAlive(),
        inventory: this.player.inventory.map(item => ({
          id: item.id,
          name: item.name,
          graphic: item.graphic,
          description: item.description
        }))
      },
      objectives: {
        key: hasKey,
        gem: hasGem,
        exitReady: hasKey && hasGem
      },
      location: current
        ? {
            x: current.x,
            y: current.y,
            name: current.name,
            description: current.description
          }
        : null,
      messages: this.messages.map(message => ({ ...message })),
      map: [...this.world.cells()].map(location => ({
        x: location.x,
        y: location.y,
        kind: location.kind,
        walkable: location.walkable,
        visited: location.visited,
        graphic: location.graphic,
        items: location.items.map(item => ({
          id: item.id,
          graphic: item.graphic
        })),
        hazards: location.hazards
          .filter(hazard => hazard.active !== false)
          .map(hazard => ({ id: hazard.id, graphic: hazard.graphic }))
      }))
    }
  }
}
