<a id="readme-top"></a>
<p align="center"><img src="assets/brand/logo.svg" width="96" alt="Fairshare"></p>
<h1 align="center">Fairshare</h1>
<p align="center">Divida a viagem. Acerte com o mínimo de transferências.</p>
<p align="center">[English](README.md) · Português · [Español](README.es.md)</p>

<p align="center"><img src="docs/assets/preview.gif" width="320" alt="Telas de grupo e acerto do Fairshare"></p>

Fairshare é um caderno local (offline-first) para dividir despesas de viagem ou moradia temporária. Registra quem pagou, quem participou e sugere o menor conjunto de transferências para quitar as contas. Sem conta, sem servidor.

> [!IMPORTANT]
> Local-first: tudo fica no aparelho. O Fairshare não movimenta dinheiro; ele diz quem deve a quem.

## O que não é

- Não é app de pagamento: nunca movimenta dinheiro.
- Não é registro bancário nem fiscal.
- Ainda sem sincronização na nuvem: use exportar/importar JSON para levar um grupo entre aparelhos.

## Início rápido

```bash
npm install
npm run web
```

Saída esperada: o app abre na lista de grupos no idioma do sistema, sem login.

## Features

- Members (2-30), expenses, settlements, exchange rates.
- Split modes: equal, by parts, by exact amounts, by percentages.
- Integer minor-unit arithmetic (0 and 3 decimal currencies such as JPY/KWD).
- Minimum-transfer settlement (exact up to 10 non-zero balances, greedy above).
- JSON export/import, schema versioned and validated with zod.
- English, Portuguese (Brazil) and Spanish; light and dark themes.
- Same codebase on Android, iOS and web (Expo / React Native).

## O que é validado

| Regra | Coberta por |
| --- | --- |
| Dinheiro exato: moedas com 0, 2 e 3 casas, arredondamento half-up | `tests/domain/money.test.ts` |
| Divisão igual, por partes, por valores exatos e por percentuais; restos distribuídos de forma determinística | `tests/domain/split.test.ts` |
| Valores exatos precisam somar o total; percentuais precisam somar 100%; sem participante desconhecido, duplicado ou vazio; sem valor negativo | `tests/domain/split.test.ts` |
| O acerto é ótimo até 10 saldos não nulos e conferido contra força bruta | `tests/domain/settle.test.ts` |
| Conversão de moeda exige taxa válida | `tests/domain/money.test.ts` |
| Importação rejeita JSON inválido, versão de schema ausente e grupo diferente; duplicados são detectados e ignorados na mesclagem | `tests/domain/exportImport.test.ts` |
| Toda chave de texto existe em inglês, português e espanhol | `tests/domain/i18n.test.ts` |
| Temas claro e escuro atingem contraste WCAG AA no texto | `tests/domain/theme-contrast.test.ts` |

## Capturas de tela

![Hero](docs/screenshots/hero.png)

Por tela, idioma (`en`, `pt-BR`, `es`) e tema em [`docs/screenshots`](docs/screenshots), geradas por `npm run screenshots`.

## Como testar

O mesmo comando do CI:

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

## Licença

MIT. Veja `LICENSE`.
