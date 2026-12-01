# MEMOR_IA

Plataforma multiagéntica open source (Apache-2.0) de **AiCHEMIST** que ejercita la memoria de adultos mayores con ejercicios de reminiscencia hechos con sus propios recuerdos. Es gratuita y vive en [memoria.aichemist.solutions](https://memoria.aichemist.solutions).

## Principios

- **Las fotos y los relatos se quedan en el dispositivo.** Viven en IndexedDB; nada sale sin permiso explícito.
- **Diseñada para no inventar recuerdos.** Todo mensaje del Compañero pasa por un Verificador basado en la hoja de hechos y por un Guardián antes de mostrarse.
- **Gratis y sin rastreo.** Sin pagos, sin publicidad, sin analítica de terceros.
- **Accesible por diseño.** Texto base de 20 px, áreas táctiles ≥ 56 px, usable con o sin voz.

## Estado y aviso importante

- **Estado:** prototipo construido y probado técnicamente; falta el piloto con familias. Los ejercicios todavía no cuentan con revisión clínica y hay una convocatoria abierta a profesionales de la salud.
- **Aviso:** Memor_IA es una herramienta de bienestar. No diagnostica, no es un tratamiento y no reemplaza la consulta con profesionales de la salud.

## Requisitos

- Node.js 20+
- npm 10+

## Cómo correrlo localmente

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abrí `http://localhost:3000`.

## Scripts

- `npm run dev` — servidor de desarrollo
- `npm run build` — compilación de producción
- `npm run typecheck` — verificación estricta de TypeScript
- `npm run lint` — ESLint
- `npm test` — pruebas unitarias con Vitest

## Licencia y propiedad intelectual

Memor_IA es **open source**: cualquier persona puede usarla, descargarla, modificarla, escalarla y mejorarla, incluso con fines comerciales, bajo los términos de la licencia [Apache-2.0](LICENSE).

La licencia otorga permisos de uso, pero no transfiere la titularidad:

- **Titular de los derechos de propiedad intelectual:** AiCHEMIST S.A. — CUIT 30-71949005-7 (Argentina). © 2026 AiCHEMIST S.A.
- Esto abarca el código fuente original, el diseño, la documentación y los prompts de Memor_IA.
- Toda copia o trabajo derivado debe conservar los avisos de copyright y el archivo [NOTICE](NOTICE) (sección 4 de la licencia).
- La marca **Memor_IA**, el nombre **AiCHEMIST**, sus logotipos e identidad visual no están cubiertos por la licencia del código. Ver [TRADEMARKS.md](TRADEMARKS.md).

## Documentación

- Especificación de Fase 1: [docs/MEMOR_IA_SPEC.md](docs/MEMOR_IA_SPEC.md)
- Reglas del repositorio: [AGENTS.md](AGENTS.md)
- Créditos: [CREDITS.md](CREDITS.md)
- Licencia: [LICENSE](LICENSE) (Apache-2.0) · Avisos: [NOTICE](NOTICE) · Marca: [TRADEMARKS.md](TRADEMARKS.md)

