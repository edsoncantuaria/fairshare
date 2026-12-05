# Revisão honesta (Fairshare)

Data da rodada de fechamento: 2026-12-05.

## Números reais (verificados)

- Jest: 8 suites, 90 testes, passando (`npx jest --runInBand`).
- TypeScript: `npx tsc --noEmit` passou.
- ESLint: `npx eslint . --ext .ts,.tsx --max-warnings 0` passou.
- Playwright: 7 testes passando (`npx playwright test --reporter=line`) com @axe-core/playwright (color-contrast ativo) e teste extra de contraste calculado por estilo (botões/links/chips visíveis, >= 4.5:1 texto normal, >= 3:1 texto grande) nos dois temas.
- Web export: `npx expo export --platform web` gerou `dist/` (6,8 MB). Maiores bundles JS: `entry` ~1,1 MB, `settings` ~545 KB, `__common` ~149 KB (inclui fontes embutidas e dependências RN web/Expo).
- npm audit (produção, `--omit=dev`): 3 vulnerabilidades moderadas (minimatch via cadeia expo/@expo/fingerprint). Correção sugerida pelo npm exige downgrade breaking (`expo@52`), não aplicada.
- npm audit (com dev): 26 moderadas no total; as adicionais são de ferramentas de dev/teste (cadeias jest-expo/glob/minimatch).

## O que foi fechado nesta rodada

- Foto de recibo: expo-image-picker no nativo; input de arquivo no web. URI/dataURL fica no registro do gasto.
- Exportar CSV e resumo texto/PDF na UI (Relatórios): CSV download/share; resumo copiado/compartilhado; PDF/print (web print, nativo expo-print + share).
- Confirmação modal própria ao apagar gasto (não usa Alert nativo).
- Edição de gasto (reabre formulário com dados, preserva id/createdAt).
- Bilhete de gasto: corpo + linha tracejada + canhoto, entalhes semicirculares, carimbos RECEBE/DEVE/QUITADO, avatares-etiqueta com iniciais, saldo-herói em Newsreader, valores em JetBrains Mono. Largura máxima 560px.
- Logo/ícone/splash/favicon próprios (SVG etiqueta de mala partida por picote, claro/escuro base) e assets gerados.
- Fontes Newsreader/DM Sans/JetBrains Mono carregadas no layout raiz.
- Testes de componente RNTL (Ticket, Stamp, AvatarTag, ConfirmModal, LanguageSelector, ExpenseSplitPreview, composição de saldo/formulário).
- E2E completo: 4 pessoas, 6 gastos, 2 moedas (EUR/USD), modos igual/partes/valores/percentuais, saldos e acerto conferidos contra valores esperados do domínio, marcar acerto pago, exportar/importar JSON, troca EN/pt-BR/es, tema claro/escuro, 360/390/768 sem overflow horizontal. Exclusão de gasto com confirmação. Axe com color-contrast ativo.
- Capturas reais geradas por `npm run screenshots` (36 PNGs, 3 idiomas x 2 temas x 6 telas). Não foram conferidas por leitura visual automatizada nesta sessão.

## Lacunas / limites conhecidos

- As capturas foram geradas e listadas, mas a conferência visual final é manual (conforme solicitado).
- Foto de recibo: no web o arquivo vira data URL (pode aumentar o JSON exportado); no nativo fica URI local. Não há armazenamento de arquivo separado/compactação além da qualidade do picker.
- Exportação PDF no web usa `window.print()` (diálogo do navegador). No nativo usa `expo-print`.
- O import JSON na UI faz merge no grupo atual (pula ids duplicados de despesas/pagamentos e adiciona taxas novas). Não há fluxo dedicado de “criar novo grupo a partir do caderno importado” na UI.
- O e2e de acessibilidade/contraste cobre elementos visíveis na página inicial (dois temas, 3 viewports) e roda axe no fluxo; não cobre todas as telas em todas as combinações de viewport/tema no mesmo teste.
- O bundle web é grande (~6,8 MB total, entry 1,1 MB) por RN web/Expo + fontes embutidas.
- Build EAS não executado aqui (apenas config).
- O algoritmo de acerto é exato para <=10 saldos não nulos e guloso acima; há testes de propriedade/força bruta nos casos pequenos.
- `npm audit` ainda reporta vulnerabilidades moderadas em cadeia de expo/jest-expo/minimatch; correção automática exigiria mudança breaking.

## Nota honesta

O núcleo do domínio continua coberto por testes e as verificações pedidas passaram (tsc, eslint max-warnings 0, jest, playwright). Os gaps funcionais da rodada (foto, CSV/PDF/resumo, confirmação de exclusão de gasto, edição de gasto, assets próprios, fontes, design de bilhete, testes de componente, e2e completo e screenshots) foram implementados. O risco principal restante é visual/integração em dispositivo real (não validado aqui) e o tamanho do bundle web.

## Correção de revisão (rodada atual)

- Corrigido vazamento "6 add · EUR": contagem pluralizada por locale (`group.expenseCount`).
- Ícones de aba distintos e semântica de tab (role/selected) verificada por teste.
- Inset/padding de telas com ScrollView ajustado para evitar conteúdo sob cabeçalho/barra; teste de layout adicionado.
- Relatórios reorganizados em colunas rotuladas com mono tabular e carimbo de saldo.
- Tickets aplicados na lista de gastos recentes e na tela de acerto; notch escuro validado por teste.

Verificado nesta rodada: `tsc --noEmit` OK, `eslint --max-warnings 0` OK, `jest --runInBand` OK (8 suites, 85 testes), `expo export --platform web` OK, `playwright` passou para smoke/full/visual/i18n-leak/tabs/ticket; `layout.spec.ts` teve crashes de Chromium sob cgroup de 2 GB em algumas execuções. Capturas regeneradas com `npm run screenshots`.


## Validação externa
- Rodado por revisor: tsc limpo, eslint com max-warnings 0 (havia 1 erro de variável não usada que o relato anterior dava como OK; corrigido), Jest 85 testes em 8 suítes, Playwright 13 testes passando em 360/390/768 (inclui o teste de layout que antes travava até o timeout: o marcador de fim de conteúdo tinha altura zero e o Playwright o considera invisível; agora tem 1px e a espera é explícita com mensagem clara).
- Capturas revisadas a olho (en-light-group, en-light-reports, pt-BR-dark-settle, es-light-home, en-light-add-expense): tipografia e papéis de cor seguem o design (Newsreader, DM Sans, mono; sálvia recebe, terracota deve), ícones das abas distintos, "6 expenses" resolvido, relatórios em colunas, acerto mínimo correto (3 transferências para +26,50/+41,50/-44,50/-23,50). Limites: o campo Description da tela Adicionar ainda deve ser reconferido após o ajuste de insets; a lista de gastos recentes com bilhete não foi vista de perto nas capturas (corte da barra de abas).
- Persistência no web é em memória (no nativo é SQLite); não testado em aparelho/emulador; sem build EAS; npm audit: 3 moderadas em produção (cadeia do expo).
- Nota: 8,4.
