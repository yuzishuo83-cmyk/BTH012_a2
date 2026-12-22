import { GameState } from './game.js'

function escapeHtml (value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export class Screen {
  constructor ({ game, document: doc, window: win } = {}) {
    this.game = game
    this.doc = doc || globalThis.document
    this.win = win || globalThis.window
    this.root = this.doc.getElementById('gameView') || this.doc.body

    this.handleSnapshot = snapshot => this.render(snapshot)
    this.handleKeyDown = event => this.onKeyDown(event)
    this.handleClick = event => this.onClick(event)
    this.handleSubmit = event => this.onSubmit(event)

    this.game.subscribe(this.handleSnapshot)
    this.doc.addEventListener('keydown', this.handleKeyDown)
    this.root.addEventListener('click', this.handleClick)
    this.root.addEventListener('submit', this.handleSubmit)

    this.render(this.game.getSnapshot())
  }

  destroy () {
    this.doc.removeEventListener('keydown', this.handleKeyDown)
    this.root.removeEventListener('click', this.handleClick)
    this.root.removeEventListener('submit', this.handleSubmit)
  }

  onKeyDown (event) {
    const target = event.target
    if (target && typeof target.matches === 'function' && target.matches('input, textarea')) {
      return
    }

    this.game.handleKey(event)
  }

  onClick (event) {
    const actionElement = event.target.closest?.('[data-action]')
    if (actionElement) {
      const action = actionElement.dataset.action
      if (action === 'fullscreen') this.toggleFullscreen()
      return
    }

    const commandElement = event.target.closest?.('[data-command]')
    if (!commandElement) return

    const result = this.game.submitCommand(commandElement.dataset.command)
    if (result?.restart) this.reload()
  }

  onSubmit (event) {
    event.preventDefault()
    const input = this.root.querySelector('[data-command-input]')
    if (!input) return

    const result = this.game.submitCommand(input.value)
    input.value = ''
    if (result?.restart) this.reload()
  }

  toggleFullscreen () {
    const element = this.doc.documentElement
    if (element?.requestFullscreen) {
      const request = element.requestFullscreen()
      if (request?.catch) request.catch(() => {})
    }
  }

  reload () {
    this.win.location?.reload()
  }

  showScreen (state) {
    this.root.dataset.screen = String(state).toLowerCase()
  }

  render (snapshot) {
    this.showScreen(snapshot.state)
    this.root.innerHTML = this.template(snapshot)
  }

  template (snapshot) {
    if (snapshot.state === GameState.WELCOME) return this.welcomeTemplate()
    if (snapshot.state === GameState.WON) return this.endTemplate(snapshot, true)
    if (snapshot.state === GameState.LOST) return this.endTemplate(snapshot, false)
    return this.gameTemplate(snapshot)
  }

  welcomeTemplate () {
    return `
      <section class="screen welcome-screen is-active" aria-labelledby="game-title">
        <div class="welcome-card panel">
          <p class="eyebrow">BTH012 · Web Adventure Game</p>
          <h1 id="game-title">Quest for the Mythical Gem</h1>
          <p class="lead">
            Wake up in a dark dungeon. Find the <strong>Key of Exit</strong>,
            recover the <strong>Mythical Gem</strong>, avoid monsters and traps,
            and escape through the gate.
          </p>
          <div class="welcome-actions">
            <button class="button button--primary" data-command="start">Start adventure</button>
            <button class="button" data-action="fullscreen">Fullscreen</button>
          </div>
          <div class="help-grid">
            <div><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> / <kbd>WASD</kbd><span>Move</span></div>
            <div><kbd>G</kbd><span>Take item</span></div>
            <div><kbd>U</kbd><span>Use potion</span></div>
            <div><kbd>I</kbd><span>Inventory</span></div>
          </div>
        </div>
      </section>
    `
  }

  endTemplate (snapshot, won) {
    const title = won ? 'You escaped!' : 'You were defeated'
    const lastMessage = snapshot.messages.at(-1)?.text || ''
    return `
      <section class="screen end-screen is-active ${won ? 'end-screen--win' : 'end-screen--lose'}">
        <div class="end-card panel">
          <div class="end-art" aria-hidden="true">${won ? '🏆' : '💀'}</div>
          <h1>${title}</h1>
          <p class="lead">${escapeHtml(lastMessage)}</p>
          <p class="muted">Turns survived: ${snapshot.turn}</p>
          <button class="button button--primary" data-command="restart">Play again</button>
        </div>
      </section>
    `
  }

  gameTemplate (snapshot) {
    return `
      <section class="screen game-screen is-active" aria-label="Adventure game">
        <header class="hud panel">
          <div class="hud-block">
            <span class="hud-label">Health</span>
            <div class="hp-pips" aria-label="${snapshot.player.hp} of ${snapshot.player.maxHp} health">
              ${this.hpPips(snapshot)}
            </div>
          </div>
          <div class="hud-block hud-objectives">
            <span class="hud-label">Objectives</span>
            <div class="objective-list">
              <span class="chip ${snapshot.objectives.key ? 'chip--done' : ''}">🗝️ Key</span>
              <span class="chip ${snapshot.objectives.gem ? 'chip--done' : ''}">💎 Gem</span>
              <span class="chip ${snapshot.objectives.exitReady ? 'chip--ready' : ''}">🚪 Exit</span>
            </div>
          </div>
          <div class="hud-block">
            <span class="hud-label">Bag</span>
            <div class="inventory">${this.inventoryTemplate(snapshot)}</div>
          </div>
        </header>

        <div class="game-layout">
          <div class="map-panel panel">
            <div class="map" role="grid" aria-label="Dungeon map">
              ${this.mapTemplate(snapshot)}
            </div>
          </div>

          <aside class="side-panel panel">
            <h2>${escapeHtml(snapshot.location?.name || 'Dungeon')}</h2>
            <p class="location-description">${escapeHtml(snapshot.location?.description || '')}</p>
            <ul class="log" aria-live="polite">
              ${snapshot.messages.map(message => `
                <li class="log-message log-message--${escapeHtml(message.kind)}">
                  ${escapeHtml(message.text)}
                </li>
              `).join('')}
            </ul>

            <form class="command-form" data-command-form>
              <label class="hud-label" for="command-input">Command</label>
              <div class="command-row">
                <input
                  id="command-input"
                  data-command-input
                  type="text"
                  autocomplete="off"
                  placeholder="go north, take key, use potion"
                >
                <button class="button button--primary" type="submit">Send</button>
              </div>
            </form>

            <div class="touch-controls" aria-label="Movement controls">
              <button class="button dpad dpad--north" data-command="north">↑</button>
              <button class="button dpad dpad--west" data-command="west">←</button>
              <button class="button dpad dpad--south" data-command="south">↓</button>
              <button class="button dpad dpad--east" data-command="east">→</button>
            </div>
            <div class="action-controls">
              <button class="button" data-command="take">Take</button>
              <button class="button" data-command="use potion">Potion</button>
              <button class="button" data-command="inventory">Bag</button>
              <button class="button" data-command="save">Save</button>
            </div>
          </aside>
        </div>
      </section>
    `
  }

  hpPips (snapshot) {
    const total = 10
    const filled = Math.ceil((snapshot.player.hp / snapshot.player.maxHp) * total)
    return Array.from({ length: total }, (_, index) => {
      const state = index < filled ? 'is-full' : 'is-empty'
      return `<span class="hp-pip ${state}"></span>`
    }).join('')
  }

  inventoryTemplate (snapshot) {
    if (snapshot.player.inventory.length === 0) {
      return '<span class="muted">empty</span>'
    }

    return snapshot.player.inventory
      .map(item => `<span class="inventory-item" title="${escapeHtml(item.name)}">${item.graphic}</span>`)
      .join('')
  }

  mapTemplate (snapshot) {
    const rows = new Map()

    for (const cell of snapshot.map) {
      if (!rows.has(cell.y)) rows.set(cell.y, [])
      rows.get(cell.y).push(cell)
    }

    return [...rows.values()].map(row => `
      <div class="map-row" role="row">
        ${row.map(cell => this.cellTemplate(cell, snapshot)).join('')}
      </div>
    `).join('')
  }

  cellTemplate (cell, snapshot) {
    const isPlayer = cell.x === snapshot.player.x && cell.y === snapshot.player.y
    const item = cell.items[0]
    const hazard = cell.hazards[0]
    let graphic = cell.graphic

    if (item) graphic = item.graphic
    if (hazard) graphic = hazard.graphic
    if (isPlayer) graphic = '🧙'

    const classes = [
      'cell',
      `cell--${cell.kind}`,
      cell.visited ? 'is-visited' : '',
      isPlayer ? 'is-player' : '',
      item ? 'has-item' : '',
      hazard ? 'has-hazard' : '',
      cell.kind === 'exit' && snapshot.objectives.exitReady ? 'is-exit-ready' : ''
    ].filter(Boolean).join(' ')

    return `<div class="${classes}" role="gridcell">${graphic}</div>`
  }
}
