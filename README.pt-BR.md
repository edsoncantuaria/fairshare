# Fairshare

Fairshare é um caderno local (offline-first) para dividir despesas de viagem ou moradia temporária. Registra quem pagou, quem participou e sugere o menor conjunto de transferências para quitar as contas.

Status: protótipo inicial funcional (domínio + UI principal + smoke test web). Veja `docs/revisao.md` para as lacunas honestas.

## O que funciona agora

- Caderno local do grupo (sem servidor, sem conta).
- Pessoas (2-30), gastos, acertos e taxas de câmbio.
- Divisão: igual, por partes, por valores exatos, por percentuais.
- Aritmética inteira em unidades menores (suporta moedas com 0 e 3 casas, como JPY/KWD).
- Sugestão de acerto com algoritmo de mínimo de transferências (exato até 10 saldos não nulos, guloso acima).
- Exportação/importação JSON (versão de esquema, validação com zod).
- Idiomas: inglês (padrão), português (Brasil), espanhol.
- Tema claro/escuro.
- Build web a partir do mesmo código Expo/React Native.

## Como rodar

```bash
npm install
npm run web
```

## Verificações de qualidade (comandos reais)

```bash
npx tsc --noEmit
npx eslint . --ext .ts,.tsx --max-warnings 0
npx jest --runInBand
npx expo export --platform web
npx playwright test --reporter=line
```

Em máquina com pouca memória, rode comandos pesados com limite, por exemplo:

```bash
systemd-run --user --scope -p MemoryMax=2G -p MemorySwapMax=0 npx jest --runInBand
```

## Licença

MIT. Veja `LICENSE`.
