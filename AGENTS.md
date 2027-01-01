# AGENTS.md

Guide for any AI agent (or human) working on Trempel. Read it fully before changing code. The owner does not write code by hand, so tests and this file are the safety net.

## Keep this file up to date

This file is part of the code. Update it **in the same change** whenever you:

- add, move or rename an important file, command, saved name, address switch or limit;
- learn something fragile or surprising (the cause of a bug, an iPhone quirk, a trap);
- make a product decision the owner asked for (add it to "Decisions");
- add or change tests, build or publishing steps.

A visible difference from the design also needs a line in `design/DEVIATIONS.md`. If a section here is wrong, fix it: a stale AGENTS.md is worse than none. Say in your report what you changed here.

## What Trempel is

A phone web app: from a feed, a chat or a catalog to an outfit on you. It also keeps people (you and up to five others), liked outfits and a card, one picture that can bring everything back. It runs fully in the browser. There is no backend yet: a stub inside the app plays it with fixed data.

- Real app: https://evanveliky-max.github.io/trempel/
- Draft: https://evanveliky-max.github.io/trempel/draft/

**Not in version 1:** a real AI, payment, accounts, App Store, work without a connection.

## Stack

- Vite 8, React 19, TypeScript 6.0, Tailwind 4, React Router 8 (addresses with `#`), Zustand 5 (state), idb 8 (IndexedDB), zod 4 (checks of data from outside), i18next 27.
- `qrcode-generator` writes the code of the card, `jsqr` reads it (loaded only when needed).
- Vitest and Testing Library (unit), Playwright and axe (journeys, pictures, accessibility), see "Testing".
- Vite strips types without checking them. `npm run typecheck` is the only type check, it is part of `npm run check`.

## Files

| Path | What it is |
|---|---|
| `src/main.tsx`, `src/App.tsx` | Entry: languages and saved data are loaded first, then the app is drawn. |
| `src/app/` | Frame of the app. `router.tsx` (all addresses; `needs()` leads to the nearest page that works when data is missing), `Shell` (frame of every page except the feed, the only part that scrolls), `PageHeader`, `BottomNav` (four tabs), `ToTop` (back to the top, only in the catalog), `PersonMenu` (who we style for, the way to the account), `ErrorPage`. Pictures of people: `Avatar` and `Face` (round), `PersonPhoto`, `PhotoStage` (large), `figure.ts` (narrower than 0.4 counts as a drawn person). `ShareButtons` (Share photo, Copy links). Hooks: `useLoad` (all loading), `useProducts`, `useOptions` (what an item can be changed for), `useBack`, `useScrollPlace`, `usePhotoUrl`. |
| `src/pages/` | One folder per screen, `index.tsx` is the page. `feed` (its `Deck`: outfits one per screen), `liked` (`/liked/:id`, the liked outfits in a `Deck`), `chat` (empty), `conversation` (`/chat/current`), `catalog`, `catalog-outfit` (outfit of the chat), `try-on`, `result`, `profile` (tabs People, Liked, My data), `person`, `new-person`, `card`, `restore`. |
| `src/ui/` | Shared controls: `Button`, `Chip`, `Select`, `Stepper`, `TextField`, `Icon` (shapes in `iconPaths.tsx`, copied from `design/source`), `Toast`, `Sheet` and `Confirm` (both on `BottomDialog`), `LoadState`, `Hanger`, `LoadingImage` (a picture with a hanger in its place until it is there, a still grey one if it cannot be loaded), `OutfitItemsSheet`, `ShopLink`, `flatLay.ts` (how clothes lie side by side). `OpenPicture` (invisible button over a picture) opens `ImageViewer` (the picture over the whole screen: back, title, share, zoom); `ZoomArea` and `zoom.ts` (two fingers, one finger, the button; pure), `sharePicture` (the file of the picture, shared through `src/share`). |
| `src/domain/` | Rules without screens: `types`, `schemas`, `filters`, `picks`, `people`, `reactions`, `temperature`. Pure, unit tested. |
| `src/api/` | `contract.ts` (what the app asks a backend for), `client.ts` (`useApi`, the place for a real backend), `validated.ts` and `schemas.ts` (check every answer), `errors.ts`, `runContractTests.ts` (tests every backend must pass), `stub/` (fixed data, `compose.ts` lays drawings over a photo, it is not an AI). |
| `src/state/` | `store.ts` (`useApp`: the one state of the app, saves itself), `appData.ts` (what is saved, and how it is read back), `demo.ts` (You and Alex of a first visit), `thread.ts` (the conversation, pure functions), `useStylist`, `useTryOn`, `useTryOnOutfit` (put an outfit on). |
| `src/storage/` | `db.ts` (the only place that opens IndexedDB; every read and write goes through its `run` and `write`), `savedData.ts` (opens, saves and wipes the state of the app), `photos.ts` (photos and their addresses), `tabs.ts` (who saved last, news between tabs), `names.ts` (every saved name). |
| `src/photo/` | Choosing a photo: `processPhoto` makes an upright JPEG of at most 1280 px without hidden data such as the place. Then `PhotoEditor` opens (`usePhotoFile`): `CropArea` (the frame), `crop.ts` (its geometry, pure), `edit.ts` (turn, mirror, cut on a canvas). `silhouette` makes a drawn person a grey shape. |
| `src/share/` | `sharePhoto` (the share menu, or a download), `text` (what Copy links copies, the address of the app), `download`. |
| `src/card/` | The card: `codec` (text of the code), `layout` (places), `render` (drawing), `read` (finding and cutting out), `found` (restoring), `saveCard` (share menu or download), `useCard`. |
| `src/i18n/`, `src/locales/en/` | Languages, prices, dates; all visible words, one file per part of the app. |
| `src/index.css` | Colour tokens, animations, `pill-40` and `pill-36` (buttons that look lower than their 44 px), `skeleton`. |
| `src/assets/` | Drawings of the first 21 products and of the demo people, `looks/`: the owner's AI try-ons for the feed. |
| `tests/e2e/`, `tests/visual/`, `tests/fixtures/cards/` | Journeys, pictures of screens, cards saved earlier. Unit tests lie next to the code, `*.test.ts(x)`. |
| `design/` | `README.md` (the look now), `DEVIATIONS.md` (differences on purpose), `reference/` (pictures for `test:visual`), `source/` (the first, dark design: only its figures, icons, animations and the card still hold). |
| `.github/workflows/` | `ci.yml` (tests of a branch), `draft.yml`, `deploy.yml`, both through `pages.yml` (builds both sites). |
| `docs/superpowers/` | Spec and plan of version 1, in Russian. All eight stages are done, although the boxes in the plan are not ticked. Written before the new look: dark colours, price tags on a figure, "See the outfit" and swaps in the chat are out of date. Where they differ, `DEVIATIONS.md` and this file are right. |

## Commands

| Command | What it does |
|---|---|
| `npm ci` | install, once |
| `npm run dev` | local server, the app is under `/trempel/` |
| `npm run check` | types, lint, unit tests, build |
| `npm run test:e2e` | whole journeys in Chromium, 390x664 (a phone screen without the bars of the browser) |
| `npm run test:visual` | screens against `design/reference`, 390 px wide (sandbox only: fonts render differently in CI) |

The last three must pass before a commit that changes the app. CI also runs the journeys in WebKit, the iPhone engine.

**Address switches**, all before the `#`:

| Switch | What it shows |
|---|---|
| `?stub=slow` | answers after 3 seconds |
| `?stub=error` | only the try-on fails |
| `?stub=offline` | everything fails |
| `?stub=fast` | no delays, for tests |
| `?loading=skeleton` | empty cards instead of the hanger |
| `?lang=en-XA` | fake long texts that show where the layout breaks |

**Publishing**

- Merging to `main` publishes the site, so it needs the owner's OK. A commit that passed CI on its branch is not tested again.
- Every push to another branch goes to the draft before its tests end. The owner looks at it on a phone, then decides about `main`. Browsers keep the start page for 10 minutes, so send the link with something new behind `?v=`.
- There is one draft for all branches: the last push wins. Two sessions on two branches replace each other's draft.
- **The draft must never be behind `main`** (the owner, 31 Dec 2026): merge the latest `main` into a branch before every push. After a push to `main`, the draft is the newest branch that CI ran on, so push the same commit to the branch too.
- Rollback: revert the commit on `main`. Running an old Deploy again is not enough: the next push to any branch builds the real app from the newest successful Deploy (read from `pages.yml`, not tried).

## Working rules

Taken over from the AGENTS.md of Wortly, the owner's other app, because the owner asked on 30 Dec 2026 for a file like that one. The owner has not confirmed them for Trempel one by one.

1. **Stay in scope.** Change only what the task asks for. Before editing, list which areas the change touches. Do not "improve" unrelated parts.
2. **Never guess about device behaviour.** If a bug depends on the phone (keyboard, scrolling, jumping), ask for facts first: screenshot or recording, device, browser. Do not ship speculative fixes.
3. **Plan before code when asked.** If the owner asks "what do you think?" or for a plan, answer with an opinion and a plan, then wait for approval.
4. **No new settings** unless the owner asks. A way back is a constant or an address switch, not a control on the screen.
5. **Say what you could not verify.** Chromium in the sandbox is not an iPhone. Say so instead of claiming that a fix works there.
6. **Know the rollback** before you publish a risky change.
7. **No em dashes** in messages to the owner.
8. **One job per file, under 300 lines** (tests and data are exempt). Split first, in its own commit and with no change in behaviour, then make the change. `src/file-size.test.ts` checks the length of the code in `src`; whether a file has one job, only a reader can tell. A long file of data goes into its list `DATA`. The shapes of the icons are data, in `src/ui/iconPaths.tsx`.

## Code rules

1. Colours come from the tokens in `src/index.css`, icons, figures and animations from `design/source`, never by eye (see `design/README.md`). A deliberate difference needs a line in `design/DEVIATIONS.md`.
2. Every visible word lives in `src/locales/en`. No text in components. ESLint finds text between tags only: words in `aria-label`, `alt`, `title` and `placeholder` slip through, so look at those yourself.
3. Screens use the API contract only and never import `src/api/stub` (ESLint checks).
4. A person's photo goes to `createTryOn` and nowhere else. The app promises that to people. The one exception: the result of a try-on goes to the share menu when the person taps Share photo (the owner's decision, 31 Dec 2026).
5. At most 5 picked items, 6 people, 24 characters in a name.
6. Works from 320 px wide, controls are at least 44 px, no motion with `prefers-reduced-motion`.
7. Write the failing test first.

## How the parts work (fragile, read before touching)

### Pages and scrolling

- The page itself must never scroll, only the part of `Shell` above the bar (the feed has its own). When a page scrolls, browsers on a phone hide their own bars, the height and the safe area change late, and a bar at the bottom trembles: seen in Chrome on an iPhone on 29 Dec 2026. `every-page.spec.ts` checks it. `useScrollPlace` therefore replaces the router's `ScrollRestoration`.
- Addresses use `#` because GitHub Pages has no fallback for deep links. The site lives under `/trempel/`.
- Loading goes through `useLoad`: a new key loads again, a late answer for an old key is dropped, `previous` keeps the last answer on the screen so that nothing jumps.
- Loading is `Hanger` everywhere. The owner keeps empty cards in reserve: `?loading=skeleton` shows them, the switch is in `src/ui/LoadState.tsx`. Do not remove them as unused.
- Pictures of clothes and outfits go through `LoadingImage`: the element around it needs `relative`, otherwise the hanger lands elsewhere. Photos of people come from the phone itself and have none.
- The search and the filters of the catalog live only while the app is open (`catalogState.ts`). The number in the search box, 2,345,123, is a constant; the real number of a search is only read out by a screen reader. Back to top (`ToTop`, `toTop` of `Shell`) scrolls the part of `Shell`, never the page, and jumps at once with `prefers-reduced-motion`. "For" is preset by the chosen person, a change by hand counts only for that person.

### Sheets and messages

- `BottomDialog` is the browser's own dialog. It is `overflow-clip` and takes the focus itself: otherwise the browser scrolls to the first button while the panel is still below the screen, and the sheet jumps. Only `Confirm` starts on a button, the safe one.
- An open dialog covers the page, so each has its own `Toaster`. The last one shows the message.

### Sharing

- `ShareButtons` reads the photo into a file as soon as it shows (`fetch` of its address, also a `blob:` one): on an iPhone the share menu opens only right after a tap, so nothing may be awaited before it. Share photo stays disabled until then.
- Without a share menu (most desktop browsers) the photo is downloaded. Unlike the card, the menu is used wherever `canShare` accepts the file, also on Android.
- Copy links writes in the tap itself. The address at the end is where the app runs: in the draft it is the draft.
- Not tried on a real phone yet: which apps keep the photo, and whether Instagram or WhatsApp accept it.

### Picks, stylist and try-on

- There is one list of picks for the catalog and the try-on. Putting an outfit on replaces it. If other picks are lost, a message offers Undo (`useTryOnOutfit`).
- The feed reads dislikes once, when it loads: a dislike must not reorder it under the finger.
- The work of the stylist goes on when the person looks at another page, so it does not belong to a component (`useStylist`). The request is everything written since the last outfit. Work that a reload cut off is marked as failed and offers Try again.
- Leaving the try-on cancels it: a late answer never opens the result. A changed item on the result also changes in the picks and in the chat, if it is the outfit of the chat.
- "Use another photo once" belongs to nobody: it is deleted with the page unless the result shows it.

### Picture over the whole screen

- A tap on a picture of clothes, an outfit of the feed, a try-on result or a photo of a person (their page, the try-on page: `PersonPhoto` with `open`, `Avatar` with a title) opens it (`OpenPicture`, `ImageViewer`). Not opened: the small faces in lists and menus (a tap opens the person), the silhouette of somebody without a photo, the small options of the result (a tap chooses), Liked (a tap opens the list, its pictures open from there).
- `OpenPicture` is an empty button over the picture, not around it: the picture stays an image for screen readers and tests. Buttons after it in the same element (prices of the feed, Before and After, remove) lie over it and keep their taps.
- The bar at the top is as high as Back (58 px, Back looks 40): the same room above and below it, the picture follows without a gap. The owner saw it uneven on 30 Dec 2026.
- The viewer is a dialog of its own. Its `cancel` stops there: React passes it on to a sheet below, and Escape would close both.
- Zoom: 1x to 4x. The button gives 2x at the middle, or the whole picture back. Two fingers zoom around the point between them, one finger moves a zoomed picture, never past its edges. The box is `touch-none`, so the browser does not zoom the page.
- Share: the picture is fetched again as a file when the viewer opens, because the share menu of an iPhone opens only right after a tap. The shops send `Access-Control-Allow-Origin: *` (Rouje, Thinking MU, Redcast Heritage, checked on 30 Dec 2026). Without a file the button stays off; without a share menu the picture is downloaded. A try-on result also shows the person's photo: sharing it is the person's own tap, the app sends it nowhere itself.

### Photo editor

- Every photo of a person goes through it: `usePhotoFile` opens `PhotoEditor` after `processPhoto`, onPhoto gets the photo only after "Use photo". Cancel keeps nothing. The card is read without it (`useFile`).
- Nothing changed: the photo from `processPhoto` goes on as it is, not saved as a JPEG once more.
- Turn and mirror work on a canvas of the whole photo, whole pixels move. The frame is in parts of the picture (`crop.ts`) and follows a turn or a mirror. A drag is counted from where the finger went down.
- The frame is at least 96 px on the screen, so that its four corners (44 px each) still fit. Corners and frame take only a pointer: there is no way to crop with the keyboard.
- E2E tests take a chosen photo with `acceptPhoto` (`tests/e2e/helpers.ts`).

### Backend

There is none yet. `src/api/contract.ts` says what the app needs. Every answer is checked against a schema.

- Connect a real one: write its client, let it pass `runContractTests`, use it in `src/api/client.ts`. Screens stay as they are.
- The catalog of the stub is 41 real products of Thinking MU, Rouje and Redcast Heritage (`src/api/stub/shopProducts.ts`): name, price, photo and address unchanged from the JSON-LD of the product pages, read on 30 Dec 2026. Category, colour, audience and season are ours. Prices and stock do not update by themselves, and a photo is gone when the shop removes it.
- The photos load straight from the sites of the shops, so those sites see the visit. No other site is asked (`app.spec.ts`).
- The eight outfits of the feed have a photo: AI try-ons that the owner made (`src/assets/looks`, places of the prices in `src/api/stub/looks.ts`). Three of them (`look-olive`, `look-fleece`, `look-navy`, 1 Jan 2027) wear the clothes of outfits of the chat and have no buttons over their prices: the owner said nobody asked for them. The prices are painted on the photo: if a price in `shopProducts.ts` changes, the photo needs a new one too. `WornOutfit` lays an invisible button over each price. Liked shows the same photo. An outfit without a photo is laid out (`FlatLay`, and `LikedTab` for old likes).
- The 21 drawings (`products.ts`, `DRAWN` in `outfits.ts`) are not offered any more. They stay for likes, picks and cards that people saved: do not remove them.
- Limits of the stub: it does not understand text (three examples have their own outfits, the rest take turns), keeps to no budget. Drawings are laid over the photo, photos of shops stand in a column beside the person.

### Saved data

| Name (`src/storage/names.ts`) | Where | What |
|---|---|---|
| `trempel` | IndexedDB, and the channel between tabs | people, picks, reactions, conversation, result; photos in a store of their own |
| `trempel-locale` | localStorage | chosen language |
| `trempel-scroll` | sessionStorage | how far each page was scrolled |

The draft and the real app have the same origin. The names of the draft begin with `trempel-draft` instead. Everything that is saved needs a name from `names.ts`, otherwise the draft changes people's data.

**Never raise `DATA_VERSION` without a migration.** There is none yet. Data of an older version counts as unreadable: the app starts with You and Alex, saves that over the people and deletes their photos once they are older than a day (tried on 30 Dec 2026). Write the migration and its test first.

Rules that keep people and photos safe, each with a test in `store.test.ts` or `safety.spec.ts`:

- A failed write opens the database again once. If it still fails, the app says so and goes on.
- Every save carries a stamp of its tab. A tab that is behind does not write, it shows what the other one saved.
- A new photo is saved before the old one is given up, and an old one is deleted only after the new state is saved. `savePhoto` fails without room (photos of people), `putPhoto` then keeps the photo until the tab is closed (try-on).
- Saved data is read part by part: an unreadable part is dropped, the people stay.
- A photo without an owner is deleted at start only when it is older than a day: another tab may be about to use it.

Safari may delete what a site saved after 7 days of use without a visit to it. An app on the Home Screen is said to be spared, and it has its own storage, apart from Safari. Source: search results about webkit.org/tracking-prevention and WebKit bugs 209501 and 237350, read on 29 Dec 2026. The pages themselves could not be opened from the sandbox, so check them before promising anything to people.

### The card

One PNG (990x1596) that holds everything: names, styles, likes and picks in a QR code, photos as pixels. There is no other copy.

- `codec.ts` makes the text of the code, `layout.ts` the places, `render.ts` draws, `read.ts` finds the code and cuts the photos out. Cards that people already saved must stay readable: if `layout.ts` or the text changes, raise the version `TRM1` and keep reading the old one. `tests/fixtures/cards` holds cards saved on 29 Dec 2026. If `old-cards.spec.ts` fails, the change is wrong, not the files: never make them anew.
- The code holds at most 997 characters while there are likes to drop, the oldest go first.
- Chats are not on the card.
- Photos are cut out as upright rectangles. An earlier version with `DOMMatrix` cut each photo at another angle, only in WebKit; the reason was not found. After a change here look at the WebKit job in CI, not only at Chromium.
- On an iPhone the share menu opens only right after a tap, so the picture is made before it.
- The card has its own fixed colours in `render.ts`: it keeps them when the app gets new ones. Cards saved before 30 Dec 2026 are grey, with the same places, so the version stayed `TRM1`.

Which reader finds the code, 29 Dec 2026, 7 cards (1, 2 and 6 people, few and many likes, the longest names) as JPEG 0.9, 0.6 and 0.4, in Chromium:

| Width | jsQR 1.4.0 | jsQR, second try enlarged | zxing-wasm 3.1.9 | zxing-wasm, second try enlarged |
|---|---|---|---|---|
| 990 px | 21 of 21 | 21 | 21 | 21 |
| 660 px | 9 of 21 | 21 | 21 | 21 |
| 495 px | 4 of 21 | 18 | 18 | 20 |

jsQR with the second try was chosen: zxing-wasm adds a 959 KB file for two more pictures, both of a card with six longest names at half size.

### Adding things

- **A screen:** folder in `src/pages`, route in `src/app/router.tsx` (with `needs()` if it needs data), its address in `PAGES` of `every-page.spec.ts` (a list by hand), a picture for `test:visual`.
- **A language:** folder in `src/locales` with the same files as `en`, its code in `SUPPORTED_LOCALES`, content in `src/api/stub/content`. The choice in My data appears by itself. Space Grotesk has no Cyrillic: Ukrainian or Russian needs a second font, set through `--font-app` and `:lang()`.
- **A file of texts:** also a line in `src/i18n/types.d.ts`, then a typo in a key fails the type check.

## Limits and constants

| Constant | Value | Where |
|---|---|---|
| `MAX_PICKS` | 5 | `src/domain/picks.ts` |
| `MAX_PEOPLE`, `MAX_NAME` | 6 (more would not fit on the card), 24 | `src/domain/people.ts` |
| `MIN_TEMPERATURE`, `MAX_TEMPERATURE` | -30, 45, the first tap gives 20 | `src/domain/temperature.ts` |
| `MAX_SIDE` | 1280 px, longest side of a photo | `src/photo/processPhoto.ts` |
| `COMFORTABLE`, `LARGEST` | 997, 2331 characters in the code of the card | `src/card/codec.ts` |
| `DATA_VERSION` | 1, see "Saved data" | `src/state/appData.ts` |
| `NORMAL` | delays of the stub | `src/api/client.ts` |

## Testing

On 31 Dec 2026, in the sandbox: `check` about 25 seconds (223 unit tests), `test:e2e` under 2 minutes (132 tests), `test:visual` 22 seconds (23 tests).

| Layer | Files | Covers |
|---|---|---|
| Rules | `domain.test.ts`, `i18n.test.ts` | picks, filters, temperature, names; prices, dates, same keys in every language, plural forms |
| API | `contract.test.ts`, `stub.test.ts` | the contract every backend must keep, every method can be cancelled; the fixed data of the stub |
| Saved data | `store.test.ts` | restart, two tabs, no room, no storage, broken or newer data, photos without an owner |
| Card | `codec.test.ts`, `layout.test.ts` | text of the code there and back, too many likes, damaged and foreign codes, places |
| State | `useStylist.test.tsx`, `useTryOn.test.tsx` | steps, details added during the work, failure, cancelling |
| Screens | `*.test.tsx` in `src/pages`, `src/app`, `src/ui` | forms, menus, sheets, late answers; only `createTryOn` gets the photo |
| Journeys | `journeys`, `feed`, `chat`, `catalog`, `catalog-outfit`, `try-on`, `result`, `share`, `people`, `profile-data`, `navigation`, `loading`, `app`, `picture` in `tests/e2e` | each part of the app as a person uses it; only photos of the shops are loaded from other sites |
| Safety | `safety`, `card`, `old-cards`, `draft` in `tests/e2e` | nothing is lost in two tabs or without room, squeezed and old cards are read, the draft never touches the real app |
| File size | `file-size.test.ts` | working rule 8: code in `src` stays under 300 lines (tests and the list `DATA` are left out) |
| Every page | `every-page.spec.ts` | long texts at 320 and 390 px, 44 px controls, the page does not scroll, axe, 1280 px |
| Pictures | `tests/visual` | screens against `design/reference`, at most 0.5% of the pixels may differ |

**Rules**

- A failing test is triaged as a mistake of the test or of the app. Never loosen or remove a test to get green.
- `design/reference` shows that nothing changed by accident. New pictures: `UPDATE_REFERENCE=1 npm run test:visual`, look at each one before you commit it. `SHOW_DIFF=1` prints how much differs. Light things on the light page can vanish within the allowed 0.5% (the text box of the feed did): after a change that is meant to be seen, take new pictures even if the test passes. Raising `maxDiffRatio` or changing a picture needs a line in `DEVIATIONS.md`.
- WebKit is not installed in the sandbox. After a push look at its job in CI.

**Traps**

- `test:visual` shows photos from the sites of the shops: it needs the network, and a changed photo there makes it fail.
- `test:e2e` and `test:visual` build the app and serve it on port 4173. Run one after the other, and do not build meanwhile.
- `@playwright/test` is pinned to `1.63.0`, the version whose Chromium is installed in the sandbox. Do not run `playwright install` there.
- `typescript` stays at `~6.0`: typescript-eslint does not accept 6.1 or newer yet.
- A change behind the `#` alone does not load the page anew. Go to `about:blank` first, otherwise the page before is tested.
- Saving takes a few milliseconds: wait with `expectSaved` (`tests/e2e/helpers.ts`) before a reload.
- WebKit for phones has no mouse wheel.
- Unit tests have no canvas and no real dialogs: `test-setup.ts` stands in for them, and `ApiContext` takes an API of the test.

### Manual iPhone checklist (cannot be automated)

From the plan of version 1 and the traps in this file.

- Add a photo from the camera: it is upright and shows.
- Save my card opens the share menu, and the picture lands in the photos. Restore from a card finds it there.
- Share photo on the try-on result and in the feed opens the share menu with the photo, on an iPhone and on Android. Copy links, then paste into Messages: the links open.
- Put the app on the Home Screen: icon and name are right, people are still there after a restart.
- Hold plus or minus of the temperature: it runs, and stops when the finger leaves.
- Scroll each page: the bar at the bottom stays still.
- Open the items of an outfit and the filters: the sheet rises without a jump.
- Open a picture: two fingers zoom it, one finger moves it, the page itself does not zoom. Share opens the share menu.

## Definition of done

1. `npm run check`, `npm run test:e2e` and `npm run test:visual` pass, and CI passes in WebKit too.
2. Only the requested areas changed.
3. `design/DEVIATIONS.md` and this file match the app.
4. The report says what was verified, what was not, and what changed in this file.
5. `main` only after the owner's OK.

## Decisions (do not undo without asking)

**The owner**

- A repository of its own, the backend as a layer inside the app, tests of several kinds (29 Dec 2026).
- The look (29 Dec 2026): light grey page, bordeaux as the only accent, clothes laid out in the feed. It replaced the dark design.
- English now, other languages must be possible at any time.
- Categories: Tops, Bottoms, Shoes, Accessories and others (now also Outerwear and Dresses).
- Three age groups, and a counter for the temperature. They stay, although newer screens of the design have more groups and a list.
- Try-on in the feed takes the clothes of the outfit on the screen.
- The feed shows AI try-ons made by the owner, on a person, instead of clothes laid out (30 Dec 2026). Three more on 1 Jan 2027, with products of the catalog and without buttons over the prices.
- No text box in the feed, asking lives in the chat (30 Dec 2026).
- The card is a bordeaux price tag, chosen from five designs after a garment bag was tried in the draft (30 Dec 2026). It replaced the grey one.
- Liked outfits have a tab in the account.
- A photo editor after a photo is chosen: full screen, crop by the corners, Rotate, Flip, Reset (variant A of three, 30 Dec 2026).
- The card with its code is real, not a picture for show.
- "Open in catalog" stands under the latest outfit of the chat.
- Share (31 Dec 2026): two buttons, "Share photo" sends the photo to the phone's share menu, "Copy links" copies each item with its shop link, the total and the address of the app. On the try-on result in a row under the photo, in the feed and in Liked at the bottom of "In this outfit" (not when that sheet opens from the result). None in the catalog. A public page for others comes later.
- A tap on a liked outfit opens the liked outfits as in the feed, from the tapped one, with a back arrow and the tab bar (31 Dec 2026). An outfit unliked or disliked there stays until the page is left.
- Real products from shops instead of drawings, data from the JSON-LD, photos as the shops give them: not cut out, not copied (30 Dec 2026).
- Chat (30 Dec 2026): the work is one row, then the outfits show at once, three in one card with arrows, each a short list of its clothes. No "See the outfit", no swap buttons.
- The search box of the catalog says "Search 2,345,123 products", a made-up number (`SHOWN_TOTAL` in `src/pages/catalog/index.tsx`), not from the API (31 Dec 2026; first a line under the box, then moved into it).
- A white circle with an arrow up takes the catalog back to the top, smoothly. It shows once the page is scrolled down by more than a screen (variant A of three, 31 Dec 2026).
- Catalog cards without a white frame: picture, shop, name, price, then "Pick" and a square shop button.
- Loading is a hanger that draws itself, also in the place of each picture of clothes. If the picture cannot be loaded, a grey hanger stays there without moving (30 Dec 2026). The empty cards stay in reserve.
- A tap on a picture opens it over the whole screen (variant S3 of several, 30 Dec 2026): the page's grey, a round Back and the title at the top, Share at the bottom left, a magnifier at the bottom right, two fingers zoom. Photos of people open too (30 Dec 2026).
- No drawn people, only a silhouette (30 Dec 2026): the plain sign of a person, on grey for everybody without a photo, and in the try-on a grey shape of the body. The drawings stay in saved data, `src/photo/silhouette.ts` turns them grey when they are shown, so old visitors see it too.

**Chosen by an AI, in the spec that the owner approved on 29 Dec 2026.** The spec says they may be changed.

- React, TypeScript and Vite: only AI writes the code, and it knows these best.
- An outfit that is put on replaces the picks, with Undo.
- Like and dislike exclude each other. A dislike moves on, and the outfit comes last next time.
- Only the last conversation is kept. Back starts a new one.
- No age group for children: their photos would go to an AI.
- Edits of a person save themselves, a new person has a button. You cannot be removed.
- A first visit shows You and Alex. After "Delete my data" only an empty You is left.

Every other difference from the design, with its reason: `design/DEVIATIONS.md`.

## Other traps

- `public/icons/*.png` are made from `public/icons/icon.svg`. Change all of them together. The icon keeps its colours: it is on people's Home Screens.
