# Fairshare

Fairshare es un cuaderno local (offline-first) para dividir gastos de viaje o vivienda temporal. Registra quién pagó, quién participó y sugiere el menor conjunto de transferencias para saldar cuentas.

Estado: prototipo inicial funcional (dominio + UI principal + smoke test web). Ver `docs/revisao.md` para las brechas honestas.

## Qué funciona ahora

- Cuaderno local del grupo (sin servidor, sin cuenta).
- Personas (2-30), gastos, pagos de saldo y tasas de cambio.
- División: igual, por partes, por importes exactos, por porcentajes.
- Aritmética entera en unidades menores (soporta monedas con 0 y 3 decimales, como JPY/KWD).
- Sugerencia de saldo con algoritmo de mínimo de transferencias (exacto hasta 10 saldos no nulos, voraz arriba).
- Exportación/importación JSON (versión de esquema, validación con zod).
- Idiomas: inglés (predeterminado), portugués (Brasil), español.
- Tema claro/oscuro.
- Build web desde el mismo código Expo/React Native.

## Ejecutar

```bash
npm install
npm run web
```

## Verificaciones de calidad (comandos reales)

```bash
npx tsc --noEmit
npx eslint . --ext .ts,.tsx --max-warnings 0
npx jest --runInBand
npx expo export --platform web
npx playwright test --reporter=line
```

En máquinas con poca memoria, ejecuta comandos pesados con límite, por ejemplo:

```bash
systemd-run --user --scope -p MemoryMax=2G -p MemorySwapMax=0 npx jest --runInBand
```

## Licencia

MIT. Ver `LICENSE`.
