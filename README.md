# Quest for the Mythical Gem

A browser-based grid adventure game built with HTML5, CSS, vanilla JavaScript ES modules and Vitest.

## Run locally

```bash
npm install
npm start
```

Then open <http://localhost:8000>.

The game can also be opened with the VS Code Live Preview extension using `html/index.html`.

## Tests and lint

```bash
npm test
npm run lint
```

The test suite contains 47 unit tests across eight files. Browser APIs are mocked in the Screen tests, and `localStorage` is replaced by an in-memory storage object.

## Gameplay

Find the **Key of Exit** and the **Mythical Gem**, avoid the monster and spike trap, then reach the exit gate.

- Move: arrow keys or `WASD`
- Take the current item: `G` or the **Take** button
- Use a potion: `U` or the **Potion** button
- Show inventory: `I` or the **Bag** button
- Text commands: `go north`, `take key`, `use potion`, `inventory`, `save`, `load`, `help`
- Mobile controls are available below the command panel

## Code structure

```text
html/
  index.html              Single HTML entry point and game container
  styles/main.css         Layout, HUD, map, responsive design and animations
  js/
    main.js               Browser bootstrap
    game.js               Command loop, turns, win/loss and snapshots
    player.js             Position, inventory, health and item usage
    world.js              Grid generation, bounds and cell generator
    location.js           Tile items, hazards and entry effects
    item.js               Items and arrow-function actions
    hazard.js             Monsters, traps and custom hazard effects
    screen.js             DOM rendering, keyboard/form/button wiring and mocks
test/                     Vitest specs for every major class and the DOM layer
docs/                     Assignment 2 part A design document
.github/workflows/        GitHub Pages deployment for the html/ directory
```

`World` exposes both a generator method (`cells()`) and `Symbol.iterator`. Item actions and UI subscriptions use arrow functions and closures. The game state is separated from DOM rendering, so game rules can be tested without a real browser.

## GitHub Pages

Pushes to `main` use `.github/workflows/static.yml` to publish the `html/` directory. In the GitHub repository settings, set **Pages → Source** to **GitHub Actions**.
