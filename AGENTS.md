# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a small Node.js and Express application. `server.js` wires middleware, API routers, and the invoice page; `routes/` contains Express route modules. Business logic is organized by domain in `lib/` (orders, pricing, tax, inventory, coupons, reports, and ledger). The browser UI lives in `public/` (`index.html`, `js/`, and `css/`). `data/db.json` is the local JSON store, `config.js` holds application settings, and `docs/` contains project documentation and diagrams. There is no separate test directory currently.

## Build, Test, and Development Commands

- `npm install` installs the Express and body-parser dependencies.
- `npm start` runs the app at `http://localhost:3000`; set `PORT` to override the port.
- `npm test` is currently a placeholder that exits with an error because no test suite is configured. Do not treat it as validation.

There is no build, lint, or formatting script configured. Run the app locally and exercise the relevant UI or API behavior when making changes.

## Coding Style & Naming Conventions

Use the existing CommonJS style (`require`/`module.exports`) and match the repository's ES5-era JavaScript conventions. Use two spaces for indentation, single-quoted strings, semicolons, and descriptive lower camel case for variables and functions. Name route and domain modules in lowercase (for example, `routes/orders.js`, `lib/pricing.js`). Keep HTTP handling in `routes/` and reusable domain calculations in `lib/`.

## Testing Guidelines

No framework, test files, or coverage threshold is configured. If adding tests, place them in a clearly named `test/` or `tests/` directory and use descriptive names such as `pricing.test.js`. Add a runnable `package.json` test script when introducing a test framework, and cover calculations and API behavior affected by the change.

## Commit & Pull Request Guidelines

The available Git history contains only the initial commit, so no established commit convention can be inferred. Use short imperative commit subjects, such as `Add order discount validation`. Pull requests should explain the user-visible change, summarize implementation choices, list verification performed, and include screenshots for UI changes. Link related issues when applicable.

## Security & Configuration

Keep secrets and deployment-specific values out of commits. `config.js` includes application and administrative settings; use environment configuration for sensitive values before deploying. Treat `data/db.json` as application data and avoid overwriting it during local development.
