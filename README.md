<a id="readme-top"></a>
<p align="center"><img src="assets/brand/logo.svg" width="96" alt="Pario"></p>
<h1 align="center">Pario</h1>
<p align="center">Split the trip. Settle with the fewest transfers.</p>
<p align="center">English · [Português](README.pt-BR.md) · [Español](README.es.md)</p>

<p align="center"><img src="docs/assets/preview.gif" width="320" alt="Pario group and settle screens"></p>

Pario is an offline-first expense-splitting notebook for trips and temporary shared homes. It tracks who paid, who participated, and suggests the smallest set of transfers to settle up. No account, no server.

> [!IMPORTANT]
> Local-first: everything stays on the device. Pario does not move money; it tells people who owes whom.

## What it is not

- Not a payment app: it never moves money.
- Not a bank or tax record.
- No cloud sync yet: use JSON export/import to move a group between devices.

## Quickstart

```bash
npm install
npm run web
```

Expected: the app opens on the group list in English (or your system language) with no sign-in.

## Features

- **Warm Paper & Burgundy UI**: 2-step expense wizard with numeric keypad and live split preview, central `+` tab bar, search by description, two columns on wide screens, light and dark themes (Space Grotesk / Hanken Grotesk / Azeret Mono).
- **Verify before paying**: each suggested transfer has a receipt with issuer, amount, expiry and integrity code; copying the receipt or the Pix code requires confirming who receives.
- Add a person without leaving the expense draft; phone, CPF and CNPJ Pix keys are formatted as typed values are saved.
- JSON import shows a preview (trip, currency, counts, integrity code) before writing anything.
- Members (2-30) with custom pin colors and optional Pix key, expenses, partial/full settlements, manual exchange rates with live preview.
- Split modes: equal, by parts, by exact amounts, by percentages, with "remember last split" option.
- Integer minor-unit arithmetic (0 and 3 decimal currencies such as JPY/KWD).
- Minimum-transfer settlement (exact up to 10 non-zero balances, greedy above) with pure EMV/BR Code **Pix copy-and-paste** generator for BRL trips.
- JSON and CSV export/import, schema versioned and validated with zod.
- English, Portuguese (Brazil) and Spanish; light and dark themes (WCAG AA contrast).
- Same codebase on Android, iOS and web (Expo / React Native).

## What it validates

| Rule | Covered by |
| --- | --- |
| Money is exact: 0, 2 and 3 decimal currencies, half-up rounding | `tests/domain/money.test.ts` |
| Equal, parts, exact-amount and percentage splits; remainders are distributed deterministically | `tests/domain/split.test.ts` |
| Exact amounts must sum to the total; percentages must sum to 100%; no unknown, duplicate or empty participants; no negative amounts | `tests/domain/split.test.ts` |
| Settlement is optimal up to 10 non-zero balances and checked against brute force | `tests/domain/settle.test.ts` |
| Pix EMV/BR Code payload formatting, ASCII sanitization, and CRC16-CCITT | `tests/domain/pix.test.ts` |
| Phone, CPF and CNPJ Pix keys are formatted and converted back to the BR Code format | `tests/domain/masks.test.ts` |
| Receipt codes are deterministic, expire in 7 days and require identity confirmation | `tests/domain/verification.test.ts` |
| Currency conversion needs a valid rate | `tests/domain/money.test.ts` |
| Import rejects invalid JSON, a missing schema version and a mismatched group; duplicates are detected and skipped on merge; `pixKey` stays backwards-compatible | `tests/domain/exportImport.test.ts` |
| Every locale key exists in English, Portuguese and Spanish | `tests/domain/i18n.test.ts` |
| Light and dark themes and member pins meet WCAG AA contrast for text | `tests/domain/theme-contrast.test.ts` |

## Screenshots

<p align="center">
  <img src="docs/screenshots/en-light-group.png" width="240" alt="Route screen (light)">
  <img src="docs/screenshots/en-light-add-expense.png" width="240" alt="New expense with numeric keypad">
  <img src="docs/screenshots/en-dark-settle.png" width="240" alt="Settle screen with Pix (dark)">
</p>

Per screen, language (`en`, `pt-BR`, `es`) and theme in [`docs/screenshots`](docs/screenshots), regenerated with `npm run screenshots`.

## How to test

The same command the CI runs:

```bash
npm run check
```

(`typecheck`, `lint`, `format:check`, `jest`; the web smoke tests run with `npm run e2e`.)

## Project layout

- `app/` Expo Router screens.
- `src/domain/` pure domain logic (money, split, balances, settle, reports, import/export).
- `src/storage/` repository interface with SQLite and in-memory implementations.
- `src/i18n/` locales and setup; `src/theme/` tokens and provider.
- `tests/domain/` Jest domain tests; `e2e/` Playwright web tests.
- `site/` static landing page; `docs/decisions.md` design decisions.

## License

MIT. See `LICENSE`.
