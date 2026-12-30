# Design

- The look since 29 December 2026: light grey `#eff1ef`, bordeaux `#7a1430` as the only accent, clothes laid out in the feed (since 30 December 2026 photos of people who wear them), round buttons. The owner chose it from pictures ("variant C") made from newer screens of the design. Its colours are the tokens in `src/index.css`.
- `source/`: the first, dark design: 21 screens as HTML. Its colours and many of its shapes are out of date. Still true: the figures, the icons, the animations and the card.
- `reference/`: pictures of the screens (390 px wide, 1x, reduced motion) for `npm run test:visual`. They are taken from the app itself and looked at before they are committed. So they show that nothing changed by accident, not that the app equals a design file. New ones: `UPDATE_REFERENCE=1 npm run test:visual`.
- `DEVIATIONS.md`: where the app differs on purpose.
