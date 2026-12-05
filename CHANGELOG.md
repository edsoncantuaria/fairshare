# Changelog

## Unreleased

- Showcase kit: README in three languages, hero/og/preview assets, static landing page in `site/`, community files, CI workflow.
- `npm run check` (typecheck, lint, format check, tests); code formatted with Prettier.

## 0.1.0 - 2026-12-05

- Initial Fairshare scaffold: Expo SDK 58 + React Native + web export.
- Domain: integer minor-unit money, split modes (equal/parts/amounts/percentages), balances, settlement minimization, currency conversion, JSON/CSV export helpers, i18n (en/pt-BR/es).
- UI: onboarding with language selector, group creation, group balances, add expense with split preview, settle suggestions, reports, settings (members/rates/export/import, language, theme).
- Tests: 77 Jest domain tests; 2 Playwright web smoke tests with axe (color-contrast enabled).
