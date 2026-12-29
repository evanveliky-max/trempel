# AGENTS.md

Guide for any AI agent working on Trempel. The owner does not write code by hand, so tests and this file are the safety net. Keep this file true in the same change.

- What to build and why: `docs/superpowers/specs/2026-12-29-trempel-design.md`
- In what order: `docs/superpowers/plans/2026-12-29-trempel-v1.md`

## Commands

| Command | What it does |
|---|---|
| `npm run check` | types, lint, unit tests, build |
| `npm run test:e2e` | whole journeys, Chromium at 390x844 |
| `npm run test:visual` | screens against `design/reference` (sandbox only: fonts render differently in CI) |

All three must pass before a commit that changes the app. CI also runs the journeys in WebKit, the iPhone engine.

## Rules

1. Looks come from `design/source`, never by eye. A deliberate difference needs a line in `design/DEVIATIONS.md`.
2. Every visible word lives in `src/locales/en`. No text in components (ESLint checks).
3. Screens use the API contract only and never import `src/api/stub` (ESLint checks).
4. A person's photo goes to `createTryOn` and nowhere else.
5. At most 5 picked items, 6 people, 24 characters in a name.
6. Works from 320 px wide, controls are at least 44 px, no motion with `prefers-reduced-motion`.
7. Write the failing test first.

## Backend

There is none yet. `src/api/contract.ts` says what the app needs, `src/api/stub` plays the backend with fixed data. Every answer is checked against a schema.

- Show any state: add `?stub=slow`, `error` (only the try-on fails), `offline` or `fast` before the `#` in the address.
- Connect a real backend: write its client, let it pass `runContractTests`, use it in `src/api/client.ts`. Screens stay as they are.
- `compose.ts` lays drawings over a photo. It is not an AI.

## Traps

- `typescript` stays at `~6.0`: typescript-eslint does not accept 6.1 or newer yet.
- `@playwright/test` is pinned to `1.63.0`, the version whose Chromium is installed in the sandbox. Do not run `playwright install` there.
- Addresses use `#` because GitHub Pages has no fallback for deep links. The site lives under `/trempel/`.
- Merging to `main` publishes the site, so it needs the owner's OK.

- Safari may delete what a site saved after 7 days of use without a visit to it. An app on the Home Screen is said to be spared, and it has its own storage, apart from Safari. Source: search results about webkit.org/tracking-prevention and WebKit bugs 209501 and 237350, read on 29 Dec 2026. The pages themselves could not be opened from the sandbox, so check them before promising anything to people.
- `public/icons/*.png` are made from `public/icons/icon.svg`. Change all of them together.

## Folders

`src/pages` screens, `src/ui` shared controls, `src/domain` rules without screens, `src/api` contract and stub, `src/storage` saved data, `src/state` app state, `src/i18n` and `src/locales` languages, `tests/e2e` journeys, `tests/visual` pictures, `design` the design.
