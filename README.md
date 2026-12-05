# Fairshare

Fairshare is an offline-first expense-splitting notebook for trips and temporary shared homes. It tracks who paid, who participated, and suggests the smallest set of transfers to settle up.

Status: early working prototype (domain + core UI + web export smoke test). See `docs/revisao.md` for honest gaps.

## What works now

- Local group notebook (no server, no account).
- Members (2-30), expenses, settlements, exchange rates.
- Split modes: equal, by parts, by exact amounts, by percentages.
- Integer minor-unit arithmetic (supports 0 and 3 decimal currencies like JPY/KWD).
- Settlement suggestions with minimum-transfer algorithm (exact for up to 10 non-zero balances, greedy above).
- JSON export/import (schema versioned, validated with zod).
- Languages: English (default), Portuguese (Brazil), Spanish.
- Light/dark theme.
- Web build from the same Expo/React Native codebase.

## Run

```bash
npm install
npm run web
```

## Quality checks (real commands)

```bash
npx tsc --noEmit
npx eslint . --ext .ts,.tsx --max-warnings 0
npx jest --runInBand
npx expo export --platform web
npx playwright test --reporter=line
```

Heavy commands should be run with memory limits on constrained machines, e.g.:

```bash
systemd-run --user --scope -p MemoryMax=2G -p MemorySwapMax=0 npx jest --runInBand
```

## Project layout

- `app/` Expo Router screens.
- `src/domain/` pure domain logic (money, split, balances, settle, reports, import/export).
- `src/storage/` repository interface + SQLite/memory implementations.
- `src/i18n/` locales and i18n setup.
- `src/theme/` theme tokens and provider.
- `tests/domain/` Jest domain tests.
- `e2e/` Playwright smoke tests.

## Docs

- `docs/ESPECIFICACAO.md` specification.
- `design/design-system.md` visual system.
- `docs/revisao.md` honest review.
- `docs/progresso.md` progress log.

## License

MIT. See `LICENSE`.
