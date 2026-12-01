# Memor_IA — Reglas del repositorio

Memor_IA es una plataforma multiagéntica open source (Apache-2.0) de AiCHEMIST que ejercita la memoria de adultos mayores con ejercicios de reminiscencia hechos con sus propios recuerdos. Es gratuita y vive en `memoria.aichemist.solutions`.

La especificación completa está en `docs/MEMOR_IA_SPEC.md`. Leela antes de empezar cualquier tarea. Estas reglas valen siempre y ganan ante cualquier duda.

## Reglas de producto (no negociables)

1. **Los recuerdos no salen del dispositivo.** Las fotos nunca se envían a ningún servidor. Nada del usuario sale sin permiso explícito.
2. **Nunca inventar un recuerdo.** Ningún texto mostrado puede afirmar un dato de la vida del usuario que no esté en la hoja de hechos del ejercicio o que el usuario no haya dicho en la sesión. Todo mensaje del Compañero pasa por el Verificador y el Guardián antes de mostrarse.
3. **Sin funciones clínicas.** No construir screening, puntajes cognitivos, alertas de deterioro ni reconocimiento facial. La app no dice de sí misma "terapia", "tratamiento" ni "diagnóstico".
4. **Gratis y sin rastreo.** Sin pagos, sin publicidad, sin analítica de terceros, sin recursos servidos desde otros dominios.
5. **Accesibilidad como requisito.** WCAG 2.2 AA como piso, texto base de 20 px, áreas táctiles de 56 px o más, todo usable sin voz.

## Stack

- Next.js (App Router), TypeScript estricto, Tailwind CSS con los tokens de `src/styles/tokens.css`.
- PWA con modo sin conexión. Despliegue en Vercel.
- Datos en IndexedDB (Dexie). Sin backend en Fase 1, salvo `/api/infer`.
- Modelos detrás de la interfaz `ModelProvider`: local (WebLLM), patrocinada (`/api/infer`), propia.
- Supabase solo a partir de la Fase 2. No agregarlo antes.
- Pruebas: Vitest y Playwright.

## Código

- Los agentes son módulos con entrada y salida tipadas (`src/agents/types.ts`). No acceden a red ni a almacenamiento por su cuenta.
- Verificador y Guardián: reglas deterministas primero, modelo solo como segunda comprobación.
- Los distractores del quiz y cualquier dato factual se generan con código, nunca con el modelo.
- Todas las cadenas de interfaz van en `src/i18n/es-AR.json`. Español rioplatense con voseo.
- Los prompts van en `src/agents/prompts/`, en español, versionados.
- Las claves van solo en variables de entorno. Nunca en el cliente ni en el repositorio.
- Cada dependencia nueva debe tener licencia compatible con Apache-2.0 y quedar anotada en `NOTICE`. No usar dependencias de núcleo cerrado.
- No tocar `LICENSE`, `TRADEMARKS.md` ni `CONTRIBUTING.md` sin pedido explícito.

## Diseño

- Papel `#F7F6F2`, tinta `#0A0A0A`, resaltador `#00FF00`, acción `#FD007A`. Tipografía Manrope autohospedada.
- El verde nunca es color de texto ni de botón: solo resaltador detrás de texto negro y líneas finas.
- El magenta se usa una sola vez por pantalla, en la acción principal.
- Una idea y una acción principal por pantalla. Mucho aire, líneas de 1 px, sin gradientes ni sombras duras.
- Limpio y sofisticado, sin copiar componentes ni iconografía de terceros.
- Respetar `prefers-reduced-motion`.

## Forma de trabajo

- Seguir el orden de la sección 16 de la especificación. Mostrar cada paso funcionando antes de avanzar.
- No construir nada de la sección 14 (fuera de alcance) aunque parezca fácil.
- Cada cambio en Verificador o Guardián corre su batería de pruebas completa.
- Antes de dar por terminada una pantalla: revisar contraste, foco de teclado, lector de pantalla y tamaño de letra máximo.
- Ante una duda de producto o de privacidad, preguntar antes de decidir.

## Lenguaje público

- No escribir "cero alucinaciones", "privacidad absoluta", "0 bytes" ni "transparencia total". Usar las formulaciones de `docs/MEMOR_IA_ACTUALIZACION_02.md`, sección 4.
- Todo número publicado sale de la batería de pruebas vigente y se presenta como prueba interna.
- El estado del proyecto es "prototipo construido y probado técnicamente" hasta que termine el piloto con familias.

## Imágenes

- Nunca subir al repositorio fotos reales de personas. Las capturas y demos usan solo `public/demo/`.
- Encuadre: `cover` solo si se pierde menos del 12 % de la imagen; si no, `contain`.

