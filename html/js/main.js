import { Game } from './game.js'
import { Screen } from './screen.js'

const game = new Game()
const screen = new Screen({ game })

window.game = game

export { game, screen }
