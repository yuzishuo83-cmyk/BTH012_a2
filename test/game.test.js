import { describe, expect, it } from 'vitest'
import { Game } from '../html/js/game.js'
import { Player } from '../html/js/player.js'
import { createPotion } from '../html/js/item.js'

function startedGame (hp = 100) {
  const game = new Game({ player: new Player({ x: 1, y: 1, hp }) })
  game.start()
  return game
}

function run (game, commands) {
  return commands.map(command => game.submitCommand(command))
}

describe('Game', () => {
  it('starts in WELCOME and enters PLAYING on start', () => {
    const game = new Game()

    expect(game.state).toBe('WELCOME')
    game.start()
    expect(game.state).toBe('PLAYING')
  })

  it('moves the player with arrow keys and WASD', () => {
    const game = startedGame()

    game.handleKey('ArrowRight')
    expect(game.player.x).toBe(2)

    game.handleKey('a')
    game.handleKey('s')
    expect(game.player.x).toBe(1)
    expect(game.player.y).toBe(2)
  })

  it('parses go, take, use and inventory text commands', () => {
    const game = startedGame()
    game.player.pickUp(createPotion())
    game.player.takeDamage(20)

    const go = game.submitCommand('go east')
    const use = game.submitCommand('use potion')
    const bag = game.submitCommand('inventory')

    expect(go.ok).toBe(true)
    expect(use.ok).toBe(true)
    expect(bag.ok).toBe(true)
  })

  it('does not move into walls or a locked exit', () => {
    const game = startedGame()

    const wall = game.submitCommand('north')
    expect(wall.ok).toBe(false)
    expect(game.player.y).toBe(1)

    run(game, ['east', 'east', 'east', 'east', 'east', 'east'])
    const locked = game.submitCommand('east')

    expect(locked.locked).toBe(true)
    expect(game.state).toBe('PLAYING')
  })

  it('picks up an item from the current location', () => {
    const game = startedGame()

    run(game, ['east', 'east', 'east'])
    const result = game.submitCommand('take potion')

    expect(result.ok).toBe(true)
    expect(game.player.hasItem('potion')).toBe(true)
    expect(game.world.getLocation(4, 1).items).toHaveLength(0)
  })

  it('uses a potion to heal the player', () => {
    const game = startedGame()
    game.player.pickUp(createPotion())
    game.player.takeDamage(40)

    const result = game.useItem('potion')

    expect(result.ok).toBe(true)
    expect(game.player.hp).toBe(90)
  })

  it('damages the player when entering a hazard tile', () => {
    const game = startedGame(10)

    run(game, ['south', 'south', 'east', 'east', 'east'])

    expect(game.player.hp).toBe(0)
    expect(game.state).toBe('LOST')
  })

  it('loses when health reaches zero', () => {
    const game = startedGame(1)
    game.move(0, 1)
    game.move(0, 1)
    game.move(1, 0)
    game.move(1, 0)
    game.move(1, 0)

    expect(game.state).toBe('LOST')
  })

  it('wins only at the exit with the gem and key', () => {
    const game = startedGame()

    run(game, [
      'south', 'south', 'south', 'south', 'south',
      'east', 'east', 'east',
      'take gem',
      'north', 'east',
      'take key',
      'east', 'east',
      'north', 'north', 'north', 'north'
    ])

    expect(game.player.hasItem('gem')).toBe(true)
    expect(game.player.hasItem('key')).toBe(true)
    expect(game.state).toBe('WON')
  })

  it('emits a snapshot after every accepted command', () => {
    const game = startedGame()
    const snapshots = []
    const unsubscribe = game.subscribe(snapshot => snapshots.push(snapshot))

    game.submitCommand('east')
    game.submitCommand('inventory')

    expect(snapshots.length).toBeGreaterThanOrEqual(2)
    expect(snapshots.at(-1).state).toBe('PLAYING')
    expect(snapshots.at(-1).map).toHaveLength(81)
    unsubscribe()
  })

  it('returns help for unknown text commands', () => {
    const game = startedGame()

    const unknown = game.submitCommand('dance')
    const help = game.submitCommand('help')

    expect(unknown.ok).toBe(false)
    expect(unknown.message).toContain('do not understand')
    expect(help.ok).toBe(true)
  })
})
