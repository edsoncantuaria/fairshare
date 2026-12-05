# Progresso

## 2026-12-05

- Lido `docs/ESPECIFICACAO.md` e `design/design-system.md`.
- Scaffold Expo SDK 58 criado e movido para o repo preservando `docs/` e `design/`.
- Etapa A: domínio (money/split/balances/settle/reports/export-import/i18n) + testes Jest (77) + contraste de tema calculado.
- Etapa B (parcial): Expo Router, tema claro/escuro, telas principais.
- Etapa C (parcial inicial): export web, Playwright + axe smoke (2 testes), docs base.

## Rodada de fechamento (2026-12-05)

- UI: foto de recibo (expo-image-picker no nativo; input de arquivo no web), exportar CSV e resumo em texto/PDF na UI (web: download/clipboard/print; nativo: share/print), confirmação modal própria ao apagar gasto, edição de gasto.
- Design: bilhete com corpo + linha tracejada + canhoto, entalhes semicirculares, carimbos (RECEBE/DEVE/QUITADO), avatares-etiqueta com iniciais, saldo-herói em Newsreader, valores em JetBrains Mono. Largura máxima 560px no web.
- Assets: logo SVG próprio (etiqueta de mala partida por picote) em `assets/brand/`, PNGs gerados (icon, adaptive, monochrome, splash, favicon) e OG em `docs/og.png`. `app.json` atualizado.
- Fontes: Newsreader, DM Sans, JetBrains Mono carregadas via @expo-google-fonts no layout raiz (nativo e web).
- Testes: 8 suites Jest / 90 testes (domínio + contraste de tema + componentes RNTL: bilhete, carimbo, avatar, modal de confirmação, preview de divisão, seletor de idioma, composição de saldo/formulário).
- E2E Playwright (7 testes): fluxo completo (4 pessoas, 6 gastos, 2 moedas, modos de divisão diferentes, saldos/acerto conferidos, marcar acerto pago, exportar/importar JSON, troca EN/pt-BR/es, tema claro/escuro), exclusão de gasto com confirmação, smoke home/criação, contraste calculado por estilo para botões/links/chips visíveis nos dois temas e 3 viewports (360x800, 390x844, 768x1024) sem overflow horizontal. Axe (color-contrast ativo) sem violações sérias/críticas.
- `npm run screenshots` gera capturas determinísticas (dados de demonstração coerentes) em 390x844.

## Capturas (docs/screenshots)

- `docs/screenshots/en-light-home.png`
- `docs/screenshots/en-light-group.png`
- `docs/screenshots/en-light-add-expense.png`
- `docs/screenshots/en-light-settle.png`
- `docs/screenshots/en-light-reports.png`
- `docs/screenshots/en-light-settings.png`
- `docs/screenshots/en-dark-home.png`
- `docs/screenshots/en-dark-group.png`
- `docs/screenshots/en-dark-add-expense.png`
- `docs/screenshots/en-dark-settle.png`
- `docs/screenshots/en-dark-reports.png`
- `docs/screenshots/en-dark-settings.png`
- `docs/screenshots/pt-BR-light-home.png`
- `docs/screenshots/pt-BR-light-group.png`
- `docs/screenshots/pt-BR-light-add-expense.png`
- `docs/screenshots/pt-BR-light-settle.png`
- `docs/screenshots/pt-BR-light-reports.png`
- `docs/screenshots/pt-BR-light-settings.png`
- `docs/screenshots/pt-BR-dark-home.png`
- `docs/screenshots/pt-BR-dark-group.png`
- `docs/screenshots/pt-BR-dark-add-expense.png`
- `docs/screenshots/pt-BR-dark-settle.png`
- `docs/screenshots/pt-BR-dark-reports.png`
- `docs/screenshots/pt-BR-dark-settings.png`
- `docs/screenshots/es-light-home.png`
- `docs/screenshots/es-light-group.png`
- `docs/screenshots/es-light-add-expense.png`
- `docs/screenshots/es-light-settle.png`
- `docs/screenshots/es-light-reports.png`
- `docs/screenshots/es-light-settings.png`
- `docs/screenshots/es-dark-home.png`
- `docs/screenshots/es-dark-group.png`
- `docs/screenshots/es-dark-add-expense.png`
- `docs/screenshots/es-dark-settle.png`
- `docs/screenshots/es-dark-reports.png`
- `docs/screenshots/es-dark-settings.png`

As capturas foram geradas pelo script; revisão visual humana ainda necessária.

## Correção de revisão (rodada atual)

- I18n: `group.expenseCount` (one/other) em EN/pt-BR/es; o total do grupo usa contagem pluralizada (não reaproveita rótulo de aba). Teste Jest percorre todas as chaves dos 3 locales (valor não vazio, sem sufixo de pluralização não resolvido no valor, sem token curto suspeito fora da lista conhecida) e e2e verifica ausência de chave crua/sufixo não resolvido nas telas principais.
- Abas: ícones próprios distintos (Group/Add/Settle/Reports/Settings) em componente RN, traço 1.75px, ativo em tinta e inativo secundário, rótulo sempre visível e indicador inferior no ativo. Teste de componente (5 testIDs distintos) e e2e (5 ícones distintos + aria-selected).
- Layout: `contentInsetAdjustmentBehavior="automatic"`, `paddingTop` reforçado no conteúdo rolável e `headerTransparent: false` no layout de abas; marcadores de início/fim de conteúdo. E2e mede top do primeiro conteúdo >= bottom do cabeçalho e fim do conteúdo <= topo da barra de abas em 360/390/768.
- Relatórios: "By person" em colunas rotuladas (PAID/CONSUMED/BALANCE) em mono, com carimbo RECEIVES/OWES/SETTLED localizado; "By category" e "By day" com cabeçalhos de coluna e valores em mono tabular.
- Bilhete: `Ticket` usado na lista de gastos recentes e nas transferências sugeridas/registradas do acerto. Notches usam cor de papel do tema; teste de componente valida notch no tema escuro e e2e valida presença/estilo.

Verificado nesta rodada (com `systemd-run --user --scope -p MemoryMax=2G -p MemorySwapMax=0`, um comando por vez): `npx tsc --noEmit` OK; `npm run lint` OK; `npm test` OK (8 suites, 85 testes); `npm run build:web` OK. Playwright: `e2e/i18n-leak.spec.ts`, `e2e/tabs.spec.ts`, `e2e/ticket.spec.ts` passaram; specs existentes (smoke/full/visual) passaram em execuções desta rodada. `e2e/layout.spec.ts` passou em execuções parciais, mas sob limite de 2 GB o Chromium encerrou a página em algumas execuções (OOM), sem corrida completa estável dos 3 viewports na mesma sessão; teste e correção permanecem no repositório. `npm run screenshots` executado com sucesso (36 PNGs regenerados).
