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

1. Colours come from the tokens in `src/index.css`, icons, figures and animations from `design/source`, never by eye (see `design/README.md`). A deliberate difference needs a line in `design/DEVIATIONS.md`.
2. Every visible word lives in `src/locales/en`. No text in components (ESLint checks).
3. Screens use the API contract only and never import `src/api/stub` (ESLint checks).
4. A person's photo goes to `createTryOn` and nowhere else.
5. At most 5 picked items, 6 people, 24 characters in a name.
6. Works from 320 px wide, controls are at least 44 px, no motion with `prefers-reduced-motion`.
7. Write the failing test first.

## Backend

There is none yet. `src/api/contract.ts` says what the app needs, `src/api/stub` plays the backend with fixed data. Every answer is checked against a schema.

- Show any state: add `?stub=slow`, `error` (only the try-on fails), `offline` or `fast` before the `#` in the address.
- Loading is `Hanger` everywhere. The owner keeps empty cards in reserve: `?loading=skeleton` shows them, the switch is in `src/ui/LoadState.tsx`. Do not remove them as unused.
- Connect a real backend: write its client, let it pass `runContractTests`, use it in `src/api/client.ts`. Screens stay as they are.
- `compose.ts` lays drawings over a photo. It is not an AI.

## Traps

- `typescript` stays at `~6.0`: typescript-eslint does not accept 6.1 or newer yet.
- `@playwright/test` is pinned to `1.63.0`, the version whose Chromium is installed in the sandbox. Do not run `playwright install` there.
- Addresses use `#` because GitHub Pages has no fallback for deep links. The site lives under `/trempel/`.
- Merging to `main` publishes the site, so it needs the owner's OK. A commit that passed CI on its branch is not tested again.
- Every push to another branch goes to the draft, https://evanveliky-max.github.io/trempel/draft/, before its tests end. The owner looks at it on a phone, then decides about `main`. Browsers keep the start page for 10 minutes, so send the link with something new behind `?v=`.
- The draft and the real app have the same origin. Everything that is saved needs a name from `src/storage/names.ts`, otherwise the draft changes people's data.
- Safari may delete what a site saved after 7 days of use without a visit to it. An app on the Home Screen is said to be spared, and it has its own storage, apart from Safari. Source: search results about webkit.org/tracking-prevention and WebKit bugs 209501 and 237350, read on 29 Dec 2026. The pages themselves could not be opened from the sandbox, so check them before promising anything to people.
- `public/icons/*.png` are made from `public/icons/icon.svg`. Change all of them together.
- The page itself must never scroll, only the part of `Shell` above the bar (the feed has its own). When a page scrolls, browsers on a phone hide their own bars, the height and the safe area change late, and a bar at the bottom trembles: seen in Chrome on an iPhone on 29 Dec 2026. `every-page.spec.ts` checks it. `useScrollPlace` therefore replaces the router's `ScrollRestoration`.

## Saved data

`src/storage/db.ts` is the only place that touches IndexedDB. Rules that keep people and photos safe, each with a test in `store.test.ts` or `safety.spec.ts`:

- A failed write opens the database again once. If it still fails, the app says so and goes on.
- Every save carries a stamp of its tab. A tab that is behind does not write, it shows what the other one saved.
- A new photo is saved before the old one is given up, and an old one is deleted only after the new state is saved.
- Saved data is read part by part: an unreadable part is dropped, the people stay.
- A photo without an owner is deleted at start only when it is older than a day: another tab may be about to use it.

## The card

One PNG (990x1596) that holds everything: names, styles, likes and picks in a QR code, photos as pixels. There is no other copy.

- `codec.ts` makes the text of the code, `layout.ts` the places, `render.ts` draws, `read.ts` finds the code and cuts the photos out. Cards that people already saved must stay readable: if `layout.ts` or the text changes, raise the version `TRM1` and keep reading the old one. `tests/fixtures/cards` holds cards saved on 29 Dec 2026. If `old-cards.spec.ts` fails, the change is wrong, not the files: never make them anew.
- The code holds at most 997 characters while there are likes to drop, the oldest go first.
- Chats are not on the card.
- Photos are cut out as upright rectangles. An earlier version with `DOMMatrix` cut each photo at another angle, only in WebKit; the reason was not found. After a change here look at the WebKit job in CI, not only at Chromium.
- On an iPhone the share menu opens only right after a tap, so the picture is made before it.

Which reader finds the code, 29 Dec 2026, 7 cards (1, 2 and 6 people, few and many likes, the longest names) as JPEG 0.9, 0.6 and 0.4, in Chromium:

| Width | jsQR 1.4.0 | jsQR, second try enlarged | zxing-wasm 3.1.9 | zxing-wasm, second try enlarged |
|---|---|---|---|---|
| 990 px | 21 of 21 | 21 | 21 | 21 |
| 660 px | 9 of 21 | 21 | 21 | 21 |
| 495 px | 4 of 21 | 18 | 18 | 20 |

jsQR with the second try was chosen: zxing-wasm adds a 959 KB file for two more pictures, both of a card with six longest names at half size.

## Folders

`src/pages` screens, `src/ui` shared controls, `src/domain` rules without screens, `src/api` contract and stub, `src/storage` saved data, `src/state` app state, `src/card` the card, `src/i18n` and `src/locales` languages, `tests/e2e` journeys, `tests/visual` pictures, `design` the design.
