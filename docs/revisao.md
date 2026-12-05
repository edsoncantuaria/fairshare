# Revisão honesta (Fairshare)

Data: 2026-12-05.

## Números reais (verificados nesta sessão)

- Jest: 7 suites, 77 testes, todos passando (`npx jest --runInBand`).
- TypeScript: `npx tsc --noEmit` passou.
- ESLint: `npx eslint . --ext .ts,.tsx --max-warnings 0` passou.
- Playwright: 2 testes passaram (`npx playwright test --reporter=line`) com axe-core ativo (violação de acessibilidade nome-visível corrigida).
- Web export: `npx expo export --platform web` gerou `dist/` (6,8 MB total; entry ~1,1 MB; bundle de settings ~548 KB; inclui fontes embutidas).

## O que foi implementado

- Domínio puro em `src/domain`: moedas/unidades menores (0/2/3 casas), split (equal/parts/amounts/percentages), resto determinístico com ledger, saldos, conversão por taxa racional inteira com arredondamento half-up apenas na conversão, acerto mínimo (exato por partição de soma zero até 10 saldos não nulos; guloso acima), relatórios, export/import JSON com versão + zod + detecção de duplicados.
- i18n EN/pt-BR/es com teste de paridade de chaves.
- Tema claro/escuro com teste de contraste calculado a partir do arquivo de tema.
- UI Expo Router: idioma na primeira tela, criar grupo, saldos, gastos, adicionar gasto com prévia, acerto com marcação de pago, relatórios, membros/moedas/taxas/export-import/tema/idioma.
- Persistência atrás de interface; SQLite no nativo e memória no web (fallback).

## Lacunas / não concluído

- E2E completo da especificação não implementado (faltam: fluxo de 6 gastos/2 moedas/modos diferentes, conferência de números contra domínio no e2e, 3 viewports 360/390/768, claro/escuro no e2e, exportar/importar caderno no fluxo e2e, capturas nos 3 idiomas). Só existe smoke e2e.
- Capturas de tela (`docs/screenshots`) não geradas.
- Testes de componente com React Native Testing Library não adicionados.
- Foto de recibo (UI) não implementada.
- Exportação PDF/CSV/resumo por botões dedicados na UI não completa (há JSON export/import; CSV/PDF helpers não expostos na UI).
- Logo/ícone/splash próprios em SVG não desenhados; assets padrão do scaffold permanecem.
- Confirmação de exclusão de gasto na UI não implementada (exclusão de grupo/pagamento tem modal).
- `app.json` não foi ajustado com ícones gerados; EAS não validado além do arquivo.
- O algoritmo de acerto é exato para <=10 saldos não nulos e guloso acima (conforme especificação), mas não há prova formal além dos testes de propriedade/força bruta dos casos pequenos.
- Build web usa `output: single`; bundle grande por fontes e dependências.

## Nota honesta

O núcleo de domínio está coberto por testes e as verificações pedidas (tsc/eslint/jest/playwright smoke) passaram. A UI cobre os fluxos principais, mas a entrega ainda não satisfaz integralmente todos os itens da Etapa C da especificação (e2e completo, capturas, docs/screenshots completos).
