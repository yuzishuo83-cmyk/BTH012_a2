export class Hazard {
  constructor ({
    id,
    name,
    description = '',
    damage = 0,
    deadly = false,
    oneShot = false,
    graphic = '⚠️',
    effect = null
  } = {}) {
    if (!id || !name) throw new Error('A hazard needs an id and a name')
    this.id = id
    this.name = name
    this.description = description
    this.damage = damage
    this.deadly = deadly
    this.oneShot = oneShot
    this.graphic = graphic
    this.effect = effect
    this.triggered = false
    this.active = true
  }

  trigger (player, context = {}) {
    if (this.triggered && this.oneShot) return null

    this.triggered = true
    let extra = {}

    if (typeof this.effect === 'function') {
      extra = this.effect(player, context, this) || {}
    } else {
      const amount = this.deadly ? player.maxHp : this.damage
      player.takeDamage(amount)
      extra.damage = amount
    }

    if (this.oneShot) this.active = false

    return {
      ok: true,
      hazardId: this.id,
      name: this.name,
      damage: extra.damage ?? this.damage,
      deadly: this.deadly,
      message: extra.message || `${this.name} hurts you!`,
      ...extra
    }
  }
}

export function createHazardById (id) {
  switch (id) {
    case 'monster':
      return new Hazard({
        id: 'monster',
        name: 'Dungeon Monster',
        description: 'A noisy monster guarding the halls.',
        damage: 25,
        graphic: '👹'
      })
    case 'trap':
      return new Hazard({
        id: 'trap',
        name: 'Spike Trap',
        description: 'Sharp spikes spring from the floor.',
        damage: 20,
        oneShot: true,
        graphic: '🕳️'
      })
    default:
      return null
  }
}
