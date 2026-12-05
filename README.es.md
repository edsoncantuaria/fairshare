<a id="readme-top"></a>
<p align="center"><img src="assets/brand/logo.svg" width="96" alt="Fairshare"></p>
<h1 align="center">Fairshare</h1>
<p align="center">Divide el viaje. Salda con las menos transferencias.</p>
<p align="center">[English](README.md) · [Português](README.pt-BR.md) · Español</p>

<p align="center"><img src="docs/assets/preview.gif" width="320" alt="Pantallas de grupo y saldado de Fairshare"></p>

Fairshare es un cuaderno local (offline-first) para dividir gastos de viaje o vivienda temporal. Registra quién pagó, quién participó y sugiere el menor conjunto de transferencias para saldar cuentas. Sin cuenta, sin servidor.

> [!IMPORTANT]
> Local-first: todo se queda en el dispositivo. Fairshare no mueve dinero; dice quién debe a quién.

## Qué no es

- No es una app de pagos: nunca mueve dinero.
- No es un registro bancario ni fiscal.
- Aún sin sincronización en la nube: usa exportar/importar JSON para llevar un grupo entre dispositivos.

## Inicio rápido

```bash
npm install
npm run web
```

Salida esperada: la app abre en la lista de grupos en el idioma del sistema, sin iniciar sesión.

## Features

- Members (2-30), expenses, settlements, exchange rates.
- Split modes: equal, by parts, by exact amounts, by percentages.
- Integer minor-unit arithmetic (0 and 3 decimal currencies such as JPY/KWD).
- Minimum-transfer settlement (exact up to 10 non-zero balances, greedy above).
- JSON export/import, schema versioned and validated with zod.
- English, Portuguese (Brazil) and Spanish; light and dark themes.
- Same codebase on Android, iOS and web (Expo / React Native).

## Qué se valida

| Regla | Cubierta por |
| --- | --- |
| Dinero exacto: monedas con 0, 2 y 3 decimales, redondeo half-up | `tests/domain/money.test.ts` |
| División igual, por partes, por importes exactos y por porcentajes; los restos se reparten de forma determinista | `tests/domain/split.test.ts` |
| Los importes exactos deben sumar el total; los porcentajes deben sumar 100%; sin participantes desconocidos, duplicados o vacíos; sin importes negativos | `tests/domain/split.test.ts` |
| El saldado es óptimo hasta 10 saldos distintos de cero y se contrasta con fuerza bruta | `tests/domain/settle.test.ts` |
| La conversión de moneda exige una tasa válida | `tests/domain/money.test.ts` |
| La importación rechaza JSON inválido, versión de esquema ausente y grupo distinto; los duplicados se detectan y se omiten al fusionar | `tests/domain/exportImport.test.ts` |
| Toda clave de texto existe en inglés, portugués y español | `tests/domain/i18n.test.ts` |
| Los temas claro y oscuro cumplen el contraste WCAG AA en el texto | `tests/domain/theme-contrast.test.ts` |

## Capturas

![Hero](docs/screenshots/hero.png)

Por pantalla, idioma (`en`, `pt-BR`, `es`) y tema en [`docs/screenshots`](docs/screenshots), generadas con `npm run screenshots`.

## Cómo probar

El mismo comando que ejecuta el CI:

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

## Licencia

MIT. Vea `LICENSE`.
