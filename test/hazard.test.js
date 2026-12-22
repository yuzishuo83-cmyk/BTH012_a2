import { describe, expect, it } from 'vitest'
import { Hazard } from '../html/js/hazard.js'
import { Player } from '../html/js/player.js'

describe('Hazard', () => {
  it('damages the player by its damage value', () => {
    const hazard = new Hazard({ id: 'monster', name: 'Monster', damage: 25 })
    const player = new Player({ hp: 100 })

    const result = hazard.trigger(player)

    expect(player.hp).toBe(75)
    expect(result.damage).toBe(25)
  })

  it('runs a custom effect such as instant drowning', () => {
    const hazard = new Hazard({
      id: 'water',
      name: 'Deep Water',
      effect: (p) => {
        p.takeDamage(p.maxHp)
        return { message: 'You drown.' }
      }
    })
    const player = new Player({ hp: 100 })

    const result = hazard.trigger(player)

    expect(player.isAlive()).toBe(false)
    expect(result.message).toBe('You drown.')
  })

  it('is consumed after triggering when one-shot', () => {
    const hazard = new Hazard({ id: 'trap', name: 'Trap', damage: 10, oneShot: true })
    const player = new Player({ hp: 100 })

    hazard.trigger(player)
    const second = hazard.trigger(player)

    expect(player.hp).toBe(90)
    expect(second).toBeNull()
    expect(hazard.active).toBe(false)
  })

  it('reports a descriptive message for the log', () => {
    const hazard = new Hazard({ id: 'spikes', name: 'Spike Trap', damage: 5 })
    const result = hazard.trigger(new Player())

    expect(result.message).toContain('Spike Trap')
  })
})
