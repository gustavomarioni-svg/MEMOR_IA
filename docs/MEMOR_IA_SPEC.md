# Memor_IA — Especificación de construcción (Fase 1: prototipo local)

> Documento para el agente de Antigravity. Describe qué construir, con qué stack, con qué diseño y cómo se sabe que está terminado.
> Reglas permanentes del repositorio: ver `AGENTS.md`. Si algo de este documento choca con `AGENTS.md`, gana `AGENTS.md`.

- **Producto:** Memor_IA, plataforma multiagéntica open source que ejercita la memoria con ejercicios de reminiscencia hechos con los recuerdos de cada persona.
- **Titular:** AiCHEMIST. **Licencia:** Apache-2.0. **URL:** `memoria.aichemist.solutions`.
- **Precio:** gratis, sin plan pago, sin publicidad, sin venta de datos.
- **Idioma de salida:** español rioplatense (voseo). Estructura lista para sumar idiomas.
- **Alcance de este documento:** Fase 1. La sección 14 lista lo que queda para fases siguientes; no construirlo ahora, pero no cerrar la puerta.

---

## 1. Principios (ordenados: si dos chocan, gana el de arriba)

1. **Los recuerdos son de la persona.** Fotos, audios y relatos viven en su dispositivo. Nada sale sin permiso explícito y reversible.
2. **Nunca inventar un recuerdo.** Todo dato que la app afirma sobre la vida del usuario tiene que estar en su baúl o haber sido dicho por él en la sesión.
3. **Gratis de verdad.** El costo de la IA se resuelve con arquitectura (modelo local primero), no cobrando.
4. **Universal.** Funciona en un celular modesto, con mala conexión, por voz, con letra grande.
5. **Complemento del cuidado humano.** No diagnostica, no trata, no reemplaza profesionales.

**Lenguaje del producto:** la app habla de "ejercicios", "recuerdos" y "acompañamiento". Nunca dice de sí misma "terapia", "tratamiento", "diagnóstico" ni "detección".

---

## 2. Usuarios

| Usuario | Quién es | Qué necesita |
| --- | --- | --- |
| Persona | Adulto mayor (60+), con o sin deterioro cognitivo leve | Una actividad diaria corta, cálida y sin frustración |
| Familiar | Hijo o nieto (25–55) que ayuda a configurar | Cargar el baúl en minutos y saber que todo queda privado |

En Fase 1 ambos usan el mismo dispositivo. No hay cuentas ni login.

---

## 3. Alcance de la Fase 1

**Se construye:**

- PWA instalable, con modo sin conexión.
- Baúl de recuerdos por carga directa: fotos de la galería o de la cámara (incluye fotos de álbumes en papel), con personas, lugar, fecha aproximada y una nota.
- Tres agentes en vivo: **Compañero**, **Verificador**, **Guardián**; más un **Orquestador** mínimo y un **Diseñador de ejercicios** que corre al abrir la sesión.
- Dos packs de ejercicios: **Recuerdo del día** y **Quiz de hitos**.
- Rachas semanales y niveles 1–10.
- Capa de modelos con tres proveedores (local, nube patrocinada, propio) detrás de una sola interfaz.
- Ajustes, exportar baúl, borrar todo, página de créditos.

**Puerta de salida de la fase:** un ejercicio completo corre en modo local sin enviar ningún dato del usuario fuera del dispositivo, y el Verificador no deja pasar ningún dato inventado en la batería de pruebas de la sección 12.

---

## 4. Stack

| Capa | Elección | Nota |
| --- | --- | --- |
| Framework | Next.js (App Router) + TypeScript estricto | Proyecto propio en Vercel, dominio `memoria.aichemist.solutions` |
| Estilos | Tailwind CSS con tokens de la sección 9 como variables CSS | Sin librería de componentes pesada |
| PWA | Manifest + service worker (precache del shell y de los packs) | Instalación desde el navegador, sin tiendas |
| Datos locales | IndexedDB (Dexie) para registros; blobs de imagen en IndexedDB u OPFS | Todo en el dispositivo |
| Modelo local | WebLLM (`@mlc-ai/web-llm`) sobre WebGPU | Modelo instruct chico y cuantizado del catálogo de WebLLM; el id va en configuración, no en el código |
| Nube patrocinada | Route handler en Vercel (`/api/infer`) hacia un endpoint compatible con OpenAI | Clave solo en variables de entorno; tope por dispositivo |
| Proveedor propio | URL base + clave que carga el usuario o la institución | Se guarda solo en el dispositivo |
| Voz | Web Speech API (síntesis y reconocimiento) con entrada de texto siempre disponible | Ver nota de privacidad en 8.4 |
| Backend | Ninguno en Fase 1 más allá de `/api/infer` | Supabase entra en Fase 2 (modo familia) |
| Pruebas | Vitest (unidad) + Playwright (flujo y red) | |

No agregar dependencias con licencias incompatibles con Apache-2.0 ni de núcleo cerrado (open core). Registrar cada dependencia nueva en `NOTICE`.

---

## 5. Arquitectura de agentes

Un solo agente habla con la persona. Los demás preparan y controlan. Cada agente es un módulo con una función pura de entrada y salida tipadas; ninguno accede a la red ni al almacenamiento por su cuenta: recibe lo que necesita del Orquestador.

```
Persona  <->  Compañero  ->  Verificador  ->  Guardián  ->  pantalla
                 ^
            Orquestador  <-  Diseñador de ejercicios  <-  Baúl
```

### 5.1 Contrato común

```ts
// src/agents/types.ts
export interface Agent<I, O> {
  name: string;
  run(input: I, ctx: AgentContext): Promise<O>;
}

export interface AgentContext {
  model: ModelProvider;      // sección 7
  locale: string;            // "es-AR"
  now: Date;
  log(event: AgentEvent): void; // registro local, nunca remoto
}
```

### 5.2 Agentes de la Fase 1

| Agente | Entrada | Salida | Usa LLM |
| --- | --- | --- | --- |
| Orquestador | Estado de sesión, historial, nivel | Próximo paso: ejercicio, turno, cierre | No (reglas) |
| Diseñador de ejercicios | Pack + recuerdos candidatos + nivel | `ExerciseInstance` con su `FactSheet` | Sí, solo para redactar consignas |
| Compañero | `ExerciseInstance`, turno del usuario, historial corto | Borrador de mensaje | Sí |
| Verificador | Borrador + `FactSheet` + lo dicho por el usuario | `ok` o `rechazado` con motivo | Reglas primero; LLM solo como segunda comprobación |
| Guardián | Turno del usuario + borrador | `ok`, `suavizar` o `detener` | Reglas primero; LLM como apoyo |

### 5.3 FactSheet: la regla que impide inventar

Cada ejercicio lleva una hoja de hechos construida solo con campos del baúl:

```ts
export interface FactSheet {
  memoryId: string;
  facts: Array<{
    field: "people" | "place" | "date" | "note" | "tags";
    value: string;
  }>;
}
```

- El Compañero recibe la hoja y la instrucción de no afirmar nada que no esté en ella o que el usuario no haya dicho en esta sesión. Puede **preguntar** libremente; no puede **afirmar** fuera de la hoja.
- El Verificador extrae del borrador años, fechas, números, nombres propios y lugares, y los contrasta con la hoja y con los turnos del usuario. Si aparece uno sin respaldo, rechaza.
- Ante un rechazo, el Compañero reintenta una vez con el motivo. Si falla de nuevo, se muestra una consigna segura predefinida del pack (texto fijo, sin datos).
- El Compañero no describe el contenido visual de una foto salvo lo que esté en la hoja.

### 5.4 Guardián

- Señales: angustia, miedo, confusión marcada ("¿dónde estoy?", "¿quién sos?"), mención de daño a sí mismo, o tres respuestas seguidas de frustración ("no sé", "no me acuerdo").
- `suavizar`: baja la dificultad, cambia a un recuerdo marcado como favorito o propone terminar.
- `detener`: corta el ejercicio, muestra un mensaje calmo y el contacto de confianza cargado en Ajustes (nombre y teléfono, con botón para llamar). En Fase 1 no envía avisos automáticos.
- Nunca hace interpretaciones clínicas ni usa palabras como "síntoma" o "deterioro".

### 5.5 Presupuesto por turno

En modo local, por turno corren como máximo dos llamadas al modelo (Compañero y, si hace falta, segunda comprobación). Objetivo: primera palabra en pantalla en menos de 3 segundos en un dispositivo compatible. El Diseñador corre al abrir la sesión, con indicador de espera.

---

## 6. Modelo de datos (local)

```ts
export interface Memory {
  id: string;
  createdAt: string;         // ISO
  photo: Blob;               // imagen reescalada (lado mayor 1600 px)
  thumb: Blob;
  people: string[];          // "Luci", "mi hermano Jorge"
  place?: string;            // "Mendoza"
  date?: { year?: number; month?: number; day?: number; approx: boolean };
  note?: string;             // lo que cuenta el familiar o la persona
  tags: string[];            // "cumpleaños", "viaje"
  favorite: boolean;
  addedBy: "persona" | "familiar";
}

export interface Session {
  id: string;
  startedAt: string;
  endedAt?: string;
  exercises: Array<{ packId: string; memoryId: string; level: number; correct?: boolean }>;
  turns: Array<{ role: "persona" | "companero"; text: string; at: string }>;
  savedStory?: string;       // relato que la persona eligió guardar
  stoppedByGuardian: boolean;
}

export interface Progress {
  level: number;             // 1 a 10
  streakDays: number;
  week: boolean[];           // L a D
  lastSessionDate?: string;
}

export interface Settings {
  displayName: string;
  aiMode: "local" | "patrocinada" | "propia";
  customEndpoint?: { baseUrl: string; apiKey: string; model: string };
  textScale: 1 | 1.15 | 1.3;
  voiceIn: boolean;
  voiceOut: boolean;
  reminderTime?: string;     // "11:00"
  trustedContact?: { name: string; phone: string };
  locale: "es-AR";
}
```

- **Exportar baúl:** un archivo `.zip` con `memories.json` y las fotos. **Importar** el mismo formato.
- **Borrar todo:** elimina IndexedDB, OPFS y cachés, con confirmación en dos pasos.
- Si la persona elige guardar un relato al cierre, se agrega como `note` del recuerdo: lo que cuenta enriquece el baúl.

---

## 7. Capa de modelos

```ts
// src/model/types.ts
export interface ModelProvider {
  id: "local" | "patrocinada" | "propia";
  available(): Promise<{ ok: boolean; reason?: string }>;
  complete(req: {
    system: string;
    messages: Array<{ role: "user" | "assistant"; content: string }>;
    maxTokens: number;
    json?: boolean;
  }): Promise<{ text: string }>;
}
```

- **Selección:** al primer uso se detecta WebGPU. Si está disponible, se ofrece el modo local explicando que requiere una descarga única (mostrar tamaño y pedir Wi-Fi). Si no, se ofrece la nube patrocinada explicando en una frase qué sale del dispositivo.
- **Nube patrocinada:** `/api/infer` recibe solo texto (consigna, hoja de hechos, turnos). **Nunca recibe fotos.** No guarda ni registra el contenido. Tope diario por dispositivo configurable por variable de entorno; al alcanzarlo, mensaje amable y opción de pasar a modo local.
- **Transparencia:** Ajustes muestra siempre qué modo está activo y qué datos salen del dispositivo en ese modo.
- Los prompts viven en `src/agents/prompts/` como archivos de texto versionados, en español.

---

## 8. Experiencia y pantallas

### 8.1 Mapa

| Ruta | Pantalla | Contenido |
| --- | --- | --- |
| `/` | Inicio | Saludo, botón principal, racha de la semana, nivel |
| `/bienvenida` | Onboarding | 3 pasos: qué es, tus recuerdos quedan en tu dispositivo, cómo te llamamos |
| `/baul` | Baúl | Grilla de recuerdos, botón agregar |
| `/baul/nuevo` | Agregar recuerdo | Foto, luego quién, dónde, cuándo, nota |
| `/sesion` | Sesión | Foto grande, burbujas, respuesta por voz o texto |
| `/sesion/cierre` | Cierre | Felicitación, racha, guardar relato |
| `/progreso` | Progreso | Semana, nivel, recuerdos visitados |
| `/ajustes` | Ajustes | Modo de IA, letra, voz, recordatorio, contacto, exportar, borrar |
| `/acerca` | Acerca y créditos | Misión, licencia, créditos, enlaces al repositorio |

### 8.2 Flujo principal

1. Abre la app. Si es la primera vez, onboarding de 3 pasos y carga de al menos 3 recuerdos (idealmente con ayuda de un familiar).
2. Inicio: "¡Hola, María! ¿Te gustaría recordar algo lindo hoy?" y un solo botón principal: **Empezar**.
3. El Orquestador elige ejercicio y recuerdo. Indicador de espera con el motivo orbital (sección 9.5).
4. Sesión de 5 a 8 minutos: foto, consigna, conversación. Entre 1 y 3 ejercicios.
5. Cierre: "¿Querés guardar lo que contaste?" Sí o No. Se actualiza la racha.

### 8.3 Packs de ejercicios

Los packs son archivos declarativos en `packs/`. Un terapeuta debe poder proponer uno sin programar.

- La respuesta correcta del Quiz sale siempre de la hoja de hechos. Los distractores se generan con código, no con el modelo.
- Ante un error, nunca "Incorrecto": se da la respuesta con calidez ("Fue en 2002. ¡Qué viaje!") y se sigue.
- Subir de nivel: 3 sesiones seguidas con buena participación o acierto. Bajar: lo decide el Guardián o dos sesiones con frustración. Nunca se muestra una baja de nivel como castigo.

### 8.4 Voz

- Salida: síntesis del navegador, velocidad 0.9, activable con un botón visible en cada burbuja.
- Entrada: botón grande de micrófono, mantener o tocar para hablar. El campo de texto siempre está disponible.
- **Privacidad:** el reconocimiento de voz de algunos navegadores procesa el audio en servidores del fabricante. Antes de activarlo por primera vez, mostrar un aviso claro y pedir confirmación. En modo local estricto, la entrada por voz queda apagada por defecto. El reconocimiento en el dispositivo es tarea de Fase 2.

### 8.5 Tono de la conversación

- Voseo rioplatense, cálido, frases cortas: "Contame", "¿Te acordás?", "¡Qué lindo!".
- Una pregunta por mensaje. Máximo 2 oraciones por burbuja.
- Emojis: como mucho uno por mensaje, y solo en la conversación (nunca en botones ni títulos).
- Nunca corregir con dureza, nunca apurar, nunca comparar con sesiones anteriores.

---

## 9. Sistema de diseño

**Dirección:** el look & feel del pitch deck V1 (papel cálido, tinta negra, resaltador verde neón, acento magenta, líneas finas, mucho aire), llevado a un nivel limpio y sofisticado: pocos elementos, jerarquía tipográfica fuerte, movimiento sutil, una sola acción principal por pantalla. Inspiración en la sobriedad de las interfaces de Apple como principio, sin copiar sus componentes ni su iconografía.

### 9.1 Color

| Token | Valor | Uso |
| --- | --- | --- |
| `--paper` | `#F7F6F2` | Fondo de toda la app |
| `--surface` | `#FFFFFF` | Tarjetas y burbujas |
| `--surface-2` | `#F3F3F3` | Burbuja del Compañero, campos |
| `--ink` | `#0A0A0A` | Texto principal |
| `--ink-2` | `#4A4A46` | Texto secundario |
| `--line` | `#E4E2DC` | Bordes y separadores de 1 px |
| `--highlight` | `#00FF00` | Resaltador detrás de texto negro; líneas finas de acento |
| `--highlight-soft` | `#D8F7D3` | Fondos suaves de estado positivo |
| `--action` | `#FD007A` | Botón principal, días de racha cumplidos |
| `--action-ink` | `#FFFFFF` | Texto sobre `--action` |
| `--level-1` → `--level-10` | de `#FFF2CC` a `#F1C232` y hasta `#E69138` | Barra de nivel en 10 pasos |
| `--danger` | `#B3261E` | Solo en "Borrar todo" |

### 9.2 Tipografía

- **Familia:** Manrope (variable, licencia OFL), autohospedada.
- **Marca:** `MEMOR_IA` en mayúsculas, tracking amplio (`0.18em`), "MEMOR_" en peso 300 e "IA" en peso 700. Solo en la bienvenida, en Acerca y como firma pequeña.
- El tamaño base es 20 px, no 16. Todo escala con `textScale` de Ajustes.
- Nada por debajo de 15 px. Sin texto en gris claro.

---

## 10. Accesibilidad (requisito, no mejora)

- WCAG 2.2 nivel AA como piso; contraste de texto de lectura en AAA.
- Todo se puede hacer sin voz y todo se puede hacer sin teclado en pantalla (opciones tocables).
- Foco visible de 3 px en `--ink` con separación. Orden de foco lógico.
- Lectores de pantalla: roles y etiquetas en español; las burbujas nuevas se anuncian con `aria-live="polite"`.
- Sin límites de tiempo. Sin gestos complejos.
- Sin modales encadenados. Confirmaciones solo para acciones destructivas.

---

## 11. Privacidad y seguridad

- Sin analítica de terceros, sin cookies de seguimiento, sin fuentes ni scripts servidos desde otros dominios.
- Cabeceras: CSP estricta, `Referrer-Policy: no-referrer`.
- Las fotos nunca salen del dispositivo en ningún modo de la Fase 1.
- Registro de eventos de agentes solo local, visible en Ajustes → "Qué hizo la app", para auditoría.

---

## 12. Criterios de aceptación

Ver lista completa en el documento de especificación de producto (funcionales, Verificador >= 40 inválidos y >= 20 válidos, Guardián >= 15 casos, Privacidad Playwright, Lighthouse >= 95).

---

## 14. Fuera de alcance en la Fase 1

- Modo familia, cuentas, sincronización, Supabase.
- Importación de redes sociales; conectores por API.
- Agentes Biógrafo, Adaptador, Cronista y Observador.
- Resumen semanal para familia o terapeuta.
- Funciones clínicas (screening, puntajes cognitivos, alertas, reconocimiento facial).
- Inglés y portugués; modo oscuro.

---

## 15. Créditos

- **Idea original y equipo creativo:** Gustavo Marioni, Juan Dupuoy y Erwin Vergara.
- **Desarrollo y mantenimiento:** AiCHEMIST.
- **Licencia:** Apache-2.0. La marca Memor_IA es de AiCHEMIST y no está cubierta por la licencia del código.

---

## 16. Orden de trabajo sugerido

1. Andamiaje: Next.js, TypeScript estricto, Tailwind, tokens, PWA, i18n, archivos legales del repositorio.
2. Sistema de diseño: componentes de la sección 9.4 en una ruta `/ui` de revisión.
3. Baúl: modelo de datos, agregar recuerdo, grilla, exportar, importar, borrar.
4. Capa de modelos: interfaz y los tres proveedores, con pantalla de selección.
5. Agentes: tipos, Diseñador, Compañero, Verificador con su batería de pruebas, Guardián con la suya, Orquestador.
6. Sesión: Recuerdo del día de punta a punta; luego Quiz de hitos.
7. Rachas, niveles, progreso, cierre.
8. Voz, ajustes, acerca y créditos.
9. Pruebas de privacidad de red, accesibilidad y Lighthouse. Despliegue en `memoria.aichemist.solutions`.

