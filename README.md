# Relatiodex

A personal app for records of your relationships, built from the open-source Sunburst Smorgasbord below. You keep a list of relationships (each with notes: yucks, yums, important dates, important people), and for each one you build interactive relationship-anarchy smorgasbord sunburst boards with Yes / No / "Maybe, let's talk"  states, save them to your own Airtable base, and share a board with the person it is about so they can build their own and compare.

## How it works

- **Backend**: your own Airtable base. Create a personal access token scoped to that base with `records:read` and `records:write`, and paste it once into the app. It is stored only in your browser's local storage and sent only to api.airtable.com. Without a token the homepage shows nothing but the token prompt, which is the privacy cover for the list of relationships.
- **Sharing**: no accounts. Share generates a long random token per board and puts the board state encoded in the invite link's URL fragment. The person who opens the link sees a blank board, builds their own (kept only in their browser), then compares side by side with yours.
- **Routing** is hash-based (`#/relationship/…`, `#/board/…`, `#/invite/…`) so the app runs on static hosting with no server rewrite rules.

## Deploying to GitHub Pages

1. Push this project to a GitHub repository (branch `main`).
2. In the repo: Settings → Pages → Source: **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) builds and publishes on every push to `main`. It sets the asset path automatically for a project repo (`username.github.io/<repo>/`) and for a user page repo (`username.github.io`).

---

# [Sunburst Smorgasbord](https://github.com/duizendnegen/sunburst-smorgasbord)

This is a tool to help you discuss and explore the relationships you'd like with your loved ones. (check out the open source running site: https://smorgasbord.plusx.black/)

## Documentation

- [The board](docs/board.md): the data model, selecting flavours, rotating and editing.
- [Local storage](docs/local-storage.md): how the board is saved, restored and reset.
- [Image download](docs/image-download.md): saving the board as a PNG.
- [Markdown format](docs/markdown-format.md): the import/export file format.
- [Internationalization](docs/i18n.md): available languages, language detection and adding a translation.

## Running the project

Requires [Node.js](https://nodejs.org/) 24 (the version CI uses).

| Command          | What it does                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------- |
| `npm install`    | Install dependencies.                                                                          |
| `npm start`      | Run the app locally at [http://localhost:3000](http://localhost:3000), reloading on changes.   |
| `npm test`       | Run the tests in watch mode. Use `npm test -- --watchAll=false` for a single run.              |
| `npm run lint`   | Lint the sources with ESLint.                                                                  |
| `npm run build`  | Build the production bundle into `build/`.                                                     |

Tests use [Jest](https://jestjs.io/) and [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) and live next to the code they test (`*.test.tsx`). Components that read board state are wrapped in a `RecoilRoot`; use the file-based i18n instance from `src/i18n.tests.tsx` so translations load without a server.

## Continuous integration and deployment

- Every pull request to `main` runs lint, tests and a production build ([`pull-request.yml`](.github/workflows/pull-request.yml)). The build runs with `CI=true`, which turns lint warnings into errors, so run `CI=true npm run build` locally if in doubt.
- Every push to `main` runs the same checks and then deploys the build to AWS S3 and CloudFront ([`main.yml`](.github/workflows/main.yml)).
