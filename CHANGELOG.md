# Changelog

## Unreleased

- **Pario v2 identity**: Deep Ochre on stone paper (light and dark), Bricolage Grotesque / DM Sans / Azeret Mono, 3–4px radius scale, and a new landing page with a full-width settlement simulator. Stored data is unchanged.
- **Rebrand to Pario**: new name, monogram, icons, landing page and Warm Paper & Burgundy tokens (light and dark). Package name, app slug, bundle ids and storage keys are unchanged, so existing data stays readable.
- 2-step expense wizard, add person from the expense without losing the draft, search by description, settings split into General / Members & Rates / Backup, two columns from 900px.
- Receipt with integrity code, 7-day expiry and identity confirmation before copying the receipt or Pix code; JSON import preview with explicit confirmation; phone/CPF/CNPJ Pix masks.
- Own toasts, modal scroll lock, tab indicator, press feedback and settled stamp, all respecting reduced motion.
- **"A Rota" redesign (#44)**: replaced Paper & Passport visual with lavender mist + violet palette (`#F5F3FA` / `#6D28D9`) and night mode (`#14101F` / `#A78BFA`), Space Grotesk + Hanken Grotesk + Azeret Mono fonts, vertical dotted route with colored payer pins (`RouteStopCard`, `RouteBadge`), central `+` tab bar, custom large numeric keypad (`NumericKeypad`), and persisted theme/split preferences.
- **Pix copia e cola**: added pure EMV/BR Code generator (`src/domain/pix.ts`) with CRC16-CCITT and unit tests, optional `pixKey` on members (backwards-compatible export/import), and partial/full settlement payment modal.
- Updated home screen (onboarding + trip search/cards with balances), route screen (My balance / All balances toggle, info popover, person & category filters), reports (segmented Person/Category/Day views + CSV/JSON/text export), settings (live manual rate example, member pin color & Pix key editor, offline notice), E2E tests, and screenshots across all 3 locales and themes.
- Showcase kit: README in three languages, hero/og/preview assets, static landing page in `site/`, community files, CI workflow.
- `npm run check` (typecheck, lint, format check, tests); code formatted with Prettier.

## 0.1.0 - 2026-12-05

- Initial Fairshare scaffold: Expo SDK 58 + React Native + web export.
- Domain: integer minor-unit money, split modes (equal/parts/amounts/percentages), balances, settlement minimization, currency conversion, JSON/CSV export helpers, i18n (en/pt-BR/es).
- UI: onboarding with language selector, group creation, group balances, add expense with split preview, settle suggestions, reports, settings (members/rates/export/import, language, theme).
- Tests: 77 Jest domain tests; 2 Playwright web smoke tests with axe (color-contrast enabled).
