import { describe, expect, it, vi } from 'vitest'
import { Game } from '../html/js/game.js'
import { Screen } from '../html/js/screen.js'

function createDomMock () {
  const input = { value: '' }
  const documentElement = {
    requestFullscreen: vi.fn().mockResolvedValue(undefined)
  }
  const root = {
    innerHTML: '',
    dataset: {},
    listeners: {},
    addEventListener (type, handler) {
      this.listeners[type] = handler
    },
    removeEventListener () {},
    querySelector () {
      return input
    }
  }
  const documentMock = {
    documentElement,
    listeners: {},
    getElementById: vi.fn(() => root),
    addEventListener (type, handler) {
      this.listeners[type] = handler
    },
    removeEventListener () {}
  }
  const windowMock = {
    location: { reload: vi.fn() }
  }

  return { root, input, documentMock, windowMock, documentElement }
}

describe('Screen', () => {
  it('renders the welcome screen on construction', () => {
    const { root, documentMock, windowMock } = createDomMock()
    const game = new Game()

    const screen = new Screen({ game, document: documentMock, window: windowMock })

    expect(root.innerHTML).toContain('welcome-screen')
    expect(root.innerHTML).toContain('Quest for the Mythical Gem')
    screen.destroy()
  })

  it('starts the game when a start button is clicked', () => {
    const { root, documentMock, windowMock } = createDomMock()
    const game = new Game()
    const screen = new Screen({ game, document: documentMock, window: windowMock })

    root.listeners.click({
      target: {
        closest: selector => selector === '[data-command]'
          ? { dataset: { command: 'start' } }
          : null
      }
    })

    expect(game.state).toBe('PLAYING')
    expect(root.innerHTML).toContain('game-screen')
    screen.destroy()
  })

  it('converts keyboard events into movement commands', () => {
    const { documentMock, windowMock } = createDomMock()
    const game = new Game()
    const screen = new Screen({ game, document: documentMock, window: windowMock })
    game.start()

    documentMock.listeners.keydown({
      key: 'ArrowRight',
      preventDefault: vi.fn(),
      target: { matches: () => false }
    })

    expect(game.player.x).toBe(2)
    screen.destroy()
  })

  it('submits text commands from the form', () => {
    const { root, input, documentMock, windowMock } = createDomMock()
    const game = new Game()
    const screen = new Screen({ game, document: documentMock, window: windowMock })
    game.start()

    input.value = 'east'
    root.listeners.submit({ preventDefault: vi.fn() })

    expect(game.player.x).toBe(2)
    expect(input.value).toBe('')
    screen.destroy()
  })

  it('uses the fullscreen browser API from a mocked event', () => {
    const { root, documentMock, windowMock, documentElement } = createDomMock()
    const game = new Game()
    const screen = new Screen({ game, document: documentMock, window: windowMock })

    root.listeners.click({
      target: {
        closest: selector => selector === '[data-action]'
          ? { dataset: { action: 'fullscreen' } }
          : null
      }
    })

    expect(documentElement.requestFullscreen).toHaveBeenCalled()
    screen.destroy()
  })
})
