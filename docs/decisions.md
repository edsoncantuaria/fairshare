# Decisions

## Reference projects (issue #44)

| Reference | What I mirrored | Where | Divergence |
| --- | --- | --- | --- |
| expo/expo | PR template Why / How / Test plan; tests next to a clear domain layer; Expo Router file-based screens | `.github/PULL_REQUEST_TEMPLATE.md`, `app/`, `tests/` | Single app, not a monorepo; Jest tests live in `tests/` instead of `__tests__` beside each file |
| react-native | `lint` with `--max-warnings 0`, a `format:check` script and Jest as the unit runner | `package.json`, `eslint.config.js`, `.prettierrc` | Prettier is checked in `npm run check` and in CI as one command |
| expo templates | Typed template with tab navigation instead of an empty app | `app/group/[id]/` tabs | Custom theme and fonts embedded with expo-font |

## Product choices

- Money is integer minor units (bigint-safe helpers); floating point never touches an amount.
- Settlement is exact up to 10 non-zero balances and checked against brute force in tests; above that it is greedy and labeled as such.
- No server and no account: groups live in SQLite on the device. Sharing a group is a validated JSON file.
- Status is always a word as well as a color (receives / owes), so the app works without color.
- The site in `site/` is a static page (HTML, CSS, JS only) with the tear-the-ticket signature; it respects `prefers-reduced-motion`.

## Open

- `app/group/[id]/settings.tsx` (642 lines), `add.tsx` (623) and `reports.tsx` (439) are over the 300-line target and should be split by section.
- Web smoke tests (`npm run e2e`) were not re-run in this pass.
