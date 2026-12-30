<a id="readme-top"></a>
<p align="center"><img src="assets/brand/logo.svg" width="96" alt="Pario"></p>
<h1 align="center">Pario</h1>
<p align="center">Divida a viagem. Acerte com o mínimo de transferências.</p>
<p align="center">[English](README.md) · Português · [Español](README.es.md)</p>

<p align="center"><img src="docs/assets/preview.gif" width="320" alt="Telas de grupo e acerto do Pario"></p>

Pario é um caderno local (offline-first) para dividir despesas de viagem ou moradia temporária. Registra quem pagou, quem participou e sugere o menor conjunto de transferências para quitar as contas. Sem conta, sem servidor.

> [!IMPORTANT]
> Local-first: tudo fica no aparelho. O Pario não movimenta dinheiro; ele diz quem deve a quem.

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

## Recursos

- **Visual Warm Paper & Burgundy**: despesa em 2 passos com teclado numérico e prévia ao vivo, barra inferior com `+` central, busca por descrição, duas colunas em telas largas, temas claro e escuro (Space Grotesk / Hanken Grotesk / Azeret Mono).
- **Conferir antes de pagar**: cada transferência sugerida tem um comprovante com emissor, valor, validade e código de integridade; copiar o comprovante ou o Pix exige confirmar quem recebe.
- Adicione uma pessoa sem perder o rascunho da despesa; chaves Pix de telefone, CPF e CNPJ são formatadas.
- A importação JSON mostra uma prévia (viagem, moeda, contagens, código de integridade) antes de gravar.
- Pessoas (2–30) com cor do pin e chave Pix opcional, despesas, pagamentos totais ou parciais, câmbio manual com exemplo ao vivo.
- Modos de divisão: igual, por partes, por valores exatos e por percentuais, com opção de lembrar a última divisão.
- Aritmética inteira em menor unidade (suporta moedas com 0, 2 e 3 casas decimais como JPY/KWD).
- Acerto mínimo de transferências (exato até 10 saldos não nulos) com gerador EMV/BR Code de **Pix copia e cola** para viagens em BRL.
- Exportação/importação JSON e CSV validada com zod.
- Português (Brasil), inglês e espanhol; temas claro e escuro (contraste WCAG AA).
- Mesma base de código para Android, iOS e web (Expo / React Native).

## O que é validado

| Regra | Coberta por |
| --- | --- |
| Dinheiro exato: moedas com 0, 2 e 3 casas, arredondamento half-up | `tests/domain/money.test.ts` |
| Divisão igual, por partes, por valores exatos e por percentuais; restos distribuídos de forma determinística | `tests/domain/split.test.ts` |
| Valores exatos precisam somar o total; percentuais precisam somar 100%; sem participante desconhecido, duplicado ou vazio; sem valor negativo | `tests/domain/split.test.ts` |
| O acerto é ótimo até 10 saldos não nulos e conferido contra força bruta | `tests/domain/settle.test.ts` |
| Payload Pix EMV/BR Code, sanitização ASCII e CRC16-CCITT | `tests/domain/pix.test.ts` |
| Chaves Pix de telefone, CPF e CNPJ são formatadas e voltam ao formato do BR Code | `tests/domain/masks.test.ts` |
| Código do comprovante é determinístico, vale 7 dias e exige confirmar a identidade | `tests/domain/verification.test.ts` |
| Conversão de moeda exige taxa válida | `tests/domain/money.test.ts` |
| Importação rejeita JSON inválido, versão de schema ausente e grupo diferente; duplicados são detectados e ignorados; `pixKey` compatível com arquivos antigos | `tests/domain/exportImport.test.ts` |
| Toda chave de texto existe em inglês, português e espanhol | `tests/domain/i18n.test.ts` |
| Temas claro, escuro e pins de pessoas atingem contraste WCAG AA | `tests/domain/theme-contrast.test.ts` |

## Capturas de tela

<p align="center">
  <img src="docs/screenshots/pt-BR-light-group.png" width="240" alt="Tela da rota (claro)">
  <img src="docs/screenshots/pt-BR-light-add-expense.png" width="240" alt="Nova despesa com teclado numérico">
  <img src="docs/screenshots/pt-BR-dark-settle.png" width="240" alt="Tela de acerto com Pix (escuro)">
</p>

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
