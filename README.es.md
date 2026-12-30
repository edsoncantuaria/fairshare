<a id="readme-top"></a>
<p align="center"><img src="assets/brand/logo.svg" width="96" alt="Pario"></p>
<h1 align="center">Pario</h1>
<p align="center">Divide el viaje. Salda con las menos transferencias.</p>
<p align="center">[English](README.md) · [Português](README.pt-BR.md) · Español</p>

<p align="center"><img src="docs/assets/preview.gif" width="320" alt="Pantallas de grupo y saldado de Pario"></p>

Pario es un cuaderno local (offline-first) para dividir gastos de viaje o vivienda temporal. Registra quién pagó, quién participó y sugiere el menor conjunto de transferencias para saldar cuentas. Sin cuenta, sin servidor.

> [!IMPORTANT]
> Local-first: todo se queda en el dispositivo. Pario no mueve dinero; dice quién debe a quién.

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

## Funcionalidades

- **Diseño Warm Paper & Burgundy**: gasto en 2 pasos con teclado numérico y vista previa en vivo, barra inferior con `+` central, búsqueda por descripción, dos columnas en pantallas anchas, temas claro y oscuro (Space Grotesk / Hanken Grotesk / Azeret Mono).
- **Verificar antes de pagar**: cada transferencia sugerida tiene un recibo con emisor, importe, validez y código de integridad; copiar el recibo o el Pix exige confirmar quién recibe.
- Añade una persona sin perder el borrador del gasto; las claves Pix de teléfono, CPF y CNPJ se formatean.
- La importación JSON muestra una vista previa (viaje, moneda, cantidades, código de integridad) antes de guardar.
- Personas (2–30) con color de pin y clave Pix opcional, gastos, pagos totales o parciales, tipo de cambio manual con ejemplo en vivo.
- Modos de división: igual, por partes, por importes exactos y por porcentajes, con opción de recordar la última división.
- Aritmética entera en unidad menor (monedas de 0, 2 y 3 decimales como JPY/KWD).
- Saldado mínimo de transferencias con generador EMV/BR Code **Pix copia y pega** para viajes en BRL.
- Exportación/importación JSON y CSV validada con zod.
- Español, portugués (Brasil) e inglés; temas claro y oscuro (contraste WCAG AA).
- Misma base de código en Android, iOS y web (Expo / React Native).

## Qué se valida

| Regla | Cubierta por |
| --- | --- |
| Dinero exacto: monedas con 0, 2 y 3 decimales, redondeo half-up | `tests/domain/money.test.ts` |
| División igual, por partes, por importes exactos y por porcentajes; los restos se reparten de forma determinista | `tests/domain/split.test.ts` |
| Los importes exactos deben sumar el total; los porcentajes deben sumar 100%; sin participantes desconocidos, duplicados o vacíos; sin importes negativos | `tests/domain/split.test.ts` |
| El saldado es óptimo hasta 10 saldos distintos de cero y se contrasta con fuerza bruta | `tests/domain/settle.test.ts` |
| Payload Pix EMV/BR Code, sanitización ASCII y CRC16-CCITT | `tests/domain/pix.test.ts` |
| Las claves Pix de teléfono, CPF y CNPJ se formatean y vuelven al formato BR Code | `tests/domain/masks.test.ts` |
| El código del recibo es determinista, vence en 7 días y exige confirmar la identidad | `tests/domain/verification.test.ts` |
| La conversión de moneda exige una tasa válida | `tests/domain/money.test.ts` |
| La importación rechaza JSON inválido, versión de esquema ausente y grupo distinto; los duplicados se omiten; `pixKey` retrocompatible | `tests/domain/exportImport.test.ts` |
| Toda clave de texto existe en inglés, portugués y español | `tests/domain/i18n.test.ts` |
| Los temas claro, oscuro y pines cumplen el contraste WCAG AA | `tests/domain/theme-contrast.test.ts` |

## Capturas

<p align="center">
  <img src="docs/screenshots/es-light-group.png" width="240" alt="Pantalla de ruta (claro)">
  <img src="docs/screenshots/es-light-add-expense.png" width="240" alt="Nuevo gasto con teclado numérico">
  <img src="docs/screenshots/es-dark-settle.png" width="240" alt="Pantalla de saldado con Pix (oscuro)">
</p>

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
