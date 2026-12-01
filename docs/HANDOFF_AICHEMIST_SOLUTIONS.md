# Memor_IA — Guía de traspaso e integración para `aichemist.solutions`

> Documento técnico y operativo para el desarrollador que gestiona **aichemist.solutions**. Contiene todo lo necesario para desplegar **Memor_IA** en `memoria.aichemist.solutions` e integrarlo en `aichemist.solutions/memoria` sin fricción.

---

## 1. Resumen del proyecto

- **Nombre:** Memor_IA (`MEMOR_IA`)
- **Desarrollo y mantenimiento:** **AiCHEMIST** (`aichemist.solutions`)
- **URL de producción:** `https://memoria.aichemist.solutions`
- **Licencia del código:** Apache-2.0 (open source): cualquier persona puede usarla, descargarla, modificarla, escalarla y mejorarla.
- **Propiedad intelectual:** © 2026 **AiCHEMIST S.A.** — CUIT 30-71949005-7. La licencia otorga permisos de uso pero no transfiere la titularidad. La marca **Memor_IA** es propiedad de AiCHEMIST S.A. (`TRADEMARKS.md`) y no está cubierta por la licencia del código.
- **Referencia creativa:** Idea original y equipo creativo: Gustavo Marioni, Juan Dupuoy y Erwin Vergara.
- **Qué hace:** Plataforma multiagéntica PWA que ejercita la memoria de adultos mayores (60+) con ejercicios de reminiscencia hechos con sus propios recuerdos (fotos e historias cargadas en su dispositivo).
- **Estado actual:** **Prototipo construido y probado técnicamente; pendiente piloto con familias y revisión clínica** (27 pruebas unitarias en Vitest, 3 pruebas E2E de privacidad de red en Playwright y build de producción de 16 rutas verificados).

---

## 2. Reglas no negociables (leer antes de desplegar o editar)

1. **Las fotos y los relatos se quedan en el dispositivo.** Las fotos se procesan y guardan exclusivamente en IndexedDB local. Ningún servidor recibe imágenes.
2. **Cero rastreo y cero terceros.** No agregar Google Analytics, Tag Manager, Meta Pixel, Hotjar, cookies de seguimiento ni fuentes externas (Manrope está autohospedada en el bundle).
3. **Lenguaje público exacto y sin términos clínicos:**
   - Memor_IA es una herramienta de bienestar. No diagnostica, no es un tratamiento y no reemplaza la consulta con profesionales de la salud.
   - No usar en la web ni en metadatos palabras como *"terapia"*, *"tratamiento"*, *"diagnóstico"*, *"detección"*, *"screening"* ni *"deterioro"*.
   - No escribir *"cero alucinaciones"*, *"privacidad absoluta"*, *"0 bytes"* ni *"transparencia total"*; usar las formulaciones de `docs/MEMOR_IA_ACTUALIZACION_02.md`, sección 4.
4. **No tocar archivos legales** (`LICENSE`, `TRADEMARKS.md`, `CONTRIBUTING.md`, `NOTICE`) sin autorización expresa.
5. **Accesibilidad obligatoria:** WCAG 2.2 AA mínimo, texto base 20 px, áreas táctiles ≥ 56 px.
6. **Imágenes públicas:** nunca subir al repositorio público fotos reales de personas. El repo público solo incluye ilustraciones libres en `public/demo/*.svg` y capturas generadas sobre ellas en `public/capturas/*.png`.

---

## 3. Arquitectura recomendada de integración

**Desplegar Memor_IA como proyecto independiente en Vercel en el subdominio `memoria.aichemist.solutions`** y conectarlo desde `aichemist.solutions` a través de la página tutorial **`aichemist.solutions/memoria`**.

Flujo completo de usuario:
`aichemist.solutions` (Home) → `aichemist.solutions/memoria` (página tutorial con identidad de AiCHEMIST) → botón `PROBAR MEMOR_IA ↗` → `https://memoria.aichemist.solutions` (PWA de Memor_IA).

### Por qué NO fusionar el código dentro del repo de `aichemist.solutions`
- Mantiene limpia la licencia **Apache-2.0** para publicar el repo open source sin exponer código privado de `aichemist.solutions`.
- Preserva la **CSP estricta** y el compromiso de cero analítica/cookies de Memor_IA aunque el sitio institucional utilice herramientas propias.
- Garantiza que el **Service Worker (`/sw.js`)** y el **`/manifest.webmanifest`** funcionen en la raíz del subdominio para instalar la PWA en Android y iOS.

---

## 4. Despliegue paso a paso en Vercel (`memoria.aichemist.solutions`)

### 4.1 Requisitos
- Node.js `20+` (probado en Node 24)
- npm `10+`
- Framework detectado automáticamente por Vercel: **Next.js 15 (App Router)**

### 4.2 Subir el repositorio y crear el proyecto en Vercel
1. Crear un repositorio independiente en GitHub (ej. `aichemist/memor-ia`, público Apache-2.0) y subir la carpeta `Memor_IA` (que ya cuenta con un primer commit limpio en `main`, excluyendo `.env.local` y `public/tutorial-screens/`).
2. En **Vercel → Add New Project**, importar ese repositorio con la configuración por defecto:
   - **Build Command:** `npm run build`
   - **Install Command:** `npm install`
   - **Output Directory:** `.next` (default de Next.js)

### 4.3 Variables de entorno en Vercel
Cargar en Vercel desde `.env.example` (**nunca commitear `.env.local` ni reutilizar en producción una clave pegada en chats; generar/rotar una clave nueva en Google AI Studio para producción**):

| Variable | Visibilidad | Descripción | Valor recomendado (verificado en pruebas) |
| --- | --- | --- | --- |
| `SPONSORED_BASE_URL` | Solo servidor | Base URL compatible con OpenAI para `/api/infer` | `https://generativelanguage.googleapis.com/v1beta/openai` |
| `SPONSORED_API_KEY` | Solo servidor | Clave de API nueva/rotada para la nube patrocinada | *(generar nueva clave en Google AI Studio)* |
| `SPONSORED_MODEL` | Solo servidor | Modelo de texto rápido y económico | `gemini-3.5-flash-lite` *(alternativa open-weight en AI Studio: `gemma-4-26b-a4b-it`)* |
| `SPONSORED_DAILY_LIMIT` | Solo servidor | Tope diario de turnos por dispositivo | `30` |
| `NEXT_PUBLIC_LOCAL_MODEL_ID` | Pública (cliente) | ID de modelo cuantizado del catálogo WebLLM | `Qwen2.5-1.5B-Instruct-q4f16_1-MLC` |

> **Importante:** `/api/infer` solo acepta texto, rechaza explícitamente cualquier payload con datos de imagen (`data:image/`, `blob:`, `base64,`), elimina bloques internos `<thought>`/`<think>` de modelos open-weight, no guarda registros de contenido y aplica el tope diario por dispositivo.

### 4.4 Configuración DNS para `memoria.aichemist.solutions`
1. En el proyecto de Vercel → **Settings → Domains** → agregar `memoria.aichemist.solutions`.
2. En el proveedor de DNS de `aichemist.solutions`, crear el registro:

```text
Tipo:   CNAME
Nombre: memoria
Valor:  cname.vercel-dns.com
TTL:    Auto / 300
```

3. Esperar la emisión automática del certificado TLS (HTTPS es obligatorio para WebGPU, cámara, micrófono y Service Worker).

---

## 5. Cómo integrarlo dentro del sitio `aichemist.solutions` (`/memoria`)

### 5.1 Paquete listo para copiar (`aichemist-memoria-tutorial/`)
El paquete exportado **`aichemist-memoria-tutorial/`** (entregado en Descargas junto a esta guía) contiene la página tutorial **"Cómo funciona Memor_IA"** lista para publicar en **`aichemist.solutions/memoria`**:
- `index.html` — construido con la identidad oficial de **AiCHEMIST** (Carbón `#0A0A0A`, Niebla `#EDEDED`, verde señal `#00E05A` / `#0B8C3E`, Plus Jakarta Sans + JetBrains Mono, etiquetas `[ ETIQUETA ]`, botones de esquinas rectas y 4 pasos del álbum al baúl).
- `tutorial-screens/*.png` — las 5 pantallas reales autorizadas (`inicio.png`, `nuevo-recuerdo.png`, `recuerdo-del-dia.png`, `quiz-de-hitos.png`, `cierre.png`).

**Para integrarlo rápido:**
- **Opción HTML estático:** copiar `aichemist-memoria-tutorial/` dentro de `public/memoria/` en el proyecto de `aichemist.solutions` para servirlo en `https://aichemist.solutions/memoria/`.
- **Opción ruta Next.js nativa:** trasladar la estructura y textos de `aichemist-memoria-tutorial/index.html` a `src/app/memoria/page.tsx` conectando el Header/Footer propios de `aichemist.solutions` y copiar `tutorial-screens/*.png` en `public/tutorial-screens/`.

**3 ítems que el equipo de `aichemist.solutions` debe completar antes de publicar `/memoria`:**
1. **Logo oficial de AiCHEMIST:** reemplazar el recuadro `LOGO OFICIAL AiCHEMIST` del encabezado por el archivo SVG/PNG oficial.
2. **Email de contacto para el piloto:** confirmar la dirección en el botón `SUMARME AL PILOTO` (actualmente `mailto:hola@aichemist.solutions`).
3. **URL del repositorio público:** confirmar el enlace exacto del repo en `VER EL CÓDIGO ↗` (y verificar que `https://memoria.aichemist.solutions` esté online antes de habilitar `PROBAR MEMOR_IA ↗`).

### 5.2 Copy de tarjeta para el Home de `aichemist.solutions`

- **Etiqueta:** `[ SOL.MEMOR_IA · CÓDIGO ABIERTO ]`
- **Marca:** `MEMOR_IA` (`MEMOR_` peso 300 + `IA` peso 700, mayúsculas, tracking `0.18em`)
- **Titular:** *Ejercitar la memoria con tus propios recuerdos.*
- **Descripción:** *Memor_IA es una app gratuita y abierta de AiCHEMIST para adultos mayores y sus familias. Encuentros de 5 a 8 minutos por día con sus fotos y sus historias. Las fotos y los relatos se quedan en el dispositivo.*
- **Puntos destacados:**
  - **Privacidad en el dispositivo:** fotos y relatos viven en IndexedDB local y no se envían a ningún servidor.
  - **Diseñada para no inventar recuerdos:** un agente conversa y otro verifica cada mensaje contra la Hoja de Hechos del baúl (en pruebas internas bloqueó 45 de 45 mensajes con datos inventados).
  - **Cuidado activo:** ante señales de angustia o confusión propone una pausa serena y deja a un toque la llamada a un familiar.
  - **IA local primero (WebLLM / WebGPU)** con respaldo de nube solo-texto y soporte para proveedor propio.
- **CTA principal:** `Ver cómo funciona` → `/memoria` (y desde `/memoria`, `PROBAR MEMOR_IA ↗` → `https://memoria.aichemist.solutions`)
- **CTA secundario (opcional):** `Ver presentación` → `https://memoria.aichemist.solutions/deck.html`
- **Aviso obligatorio:** *Memor_IA es una herramienta de bienestar. No diagnostica, no es un tratamiento y no reemplaza la consulta con profesionales de la salud. Licencia Apache-2.0 — Desarrollo y mantenimiento: AiCHEMIST. (Idea original y equipo creativo: Gustavo Marioni, Juan Dupuoy y Erwin Vergara.)*

---

## 6. Mapa técnico del repositorio Memor_IA

```text
Memor_IA/
├── AGENTS.md                        # Reglas permanentes del repositorio (incluye lenguaje público e imágenes)
├── docs/
│   ├── MEMOR_IA_SPEC.md             # Especificación completa Fase 1
│   ├── MEMOR_IA_ACTUALIZACION_02.md # Delta UX/UI revisada, lenguaje público y tutorial
│   └── HANDOFF_AICHEMIST_SOLUTIONS.md
├── LICENSE / NOTICE / TRADEMARKS.md / CONTRIBUTING.md / CREDITS.md
├── packs/
│   ├── recuerdo-del-dia/            # Pack declarativo YAML + prompt
│   └── quiz-de-hitos/               # Pack declarativo YAML + prompt
├── public/
│   ├── deck.html                    # Deck de presentación (11 láminas 960x540, Manrope autohospedada)
│   ├── demo/*.svg                   # 4 ilustraciones libres del baúl de demostración (sin fotos reales)
│   ├── capturas/*.png               # Capturas generadas sobre public/demo/ con npm run capturas
│   ├── fonts/                       # Fuente Manrope variable autohospedada (WOFF2)
│   ├── sw.js                        # Service Worker (offline shell)
│   └── icons/                       # Íconos PWA (SVG, 192px, 512px)
├── scripts/
│   └── capturas.mjs                 # Genera capturas reales a 390x844 con Playwright (npm run capturas)
├── src/
│   ├── app/
│   │   ├── page.tsx                 # / (Inicio)
│   │   ├── bienvenida/page.tsx      # /bienvenida (Onboarding 3 pasos + demo)
│   │   ├── baul/page.tsx            # /baul (Grilla 2 cols, favoritos, modo familiar, .zip, borrar)
│   │   ├── baul/nuevo/page.tsx      # /baul/nuevo (Carga y reescalado local 1600px)
│   │   ├── sesion/page.tsx          # /sesion (Recuerdo del día + Quiz de hitos + Pausa del Guardián)
│   │   ├── sesion/cierre/page.tsx   # /sesion/cierre (Racha, nivel, guardar relato)
│   │   ├── progreso/page.tsx        # /progreso (Semana, nivel, recuerdos visitados)
│   │   ├── ajustes/page.tsx         # /ajustes (IA, letra, voz, contacto, auditoría)
│   │   ├── modelo/page.tsx          # /modelo (Selector de proveedor IA)
│   │   ├── acerca/page.tsx          # /acerca (Misión, aviso de bienestar, créditos)
│   │   ├── ui/page.tsx              # /ui (Catálogo interactivo del sistema de diseño)
│   │   ├── manifest.ts              # /manifest.webmanifest
│   │   └── api/infer/route.ts       # /api/infer (Proxy nube patrocinada, solo texto)
│   ├── agents/                      # Diseñador, Compañero, Verificador, Guardián, Orquestador
│   ├── lib/                         # photoFit.ts (regla 12%), speech.ts (Web Speech API)
│   ├── model/                       # ModelProvider: local (WebLLM), patrocinada, propia
│   ├── store/                       # Dexie (IndexedDB), demo.ts, reescalado, ZIP, progreso
│   ├── ui/                          # Componentes accesibles del sistema de diseño
│   ├── i18n/                        # es-AR.json (voseo rioplatense)
│   └── styles/tokens.css            # Variables CSS de diseño
└── tests/
    ├── verifier/                    # 45 inválidos + 22 válidos + doble fallo
    ├── guardian/                    # 17 casos angustia/confusión + 3 "no me acuerdo"
    ├── agents/                      # Distractores deterministas del Quiz
    ├── model/                       # Validación /api/infer, rate limit y stripModelThoughtTags
    ├── store/                       # Round-trip ZIP y progresión rachas/niveles
    ├── ui/                          # Regla de encuadre 12% (photoFit)
    └── e2e/                         # Playwright: privacidad de red, flujo y a11y
```

---

## 7. Comandos de desarrollo y verificación

```bash
# Instalar dependencias
npm install

# Correr en local (http://localhost:3000)
npm run dev

# Verificación completa antes de cada deploy
npm run typecheck    # tsc --noEmit
npm run lint         # eslint .
npm test             # Vitest (27 pruebas unitarias en 8 archivos)
npm run build        # Compilación de producción (16 rutas)
npm run test:e2e     # Playwright (3 pruebas: privacidad de red, flujo completo y accesibilidad)
npm run capturas     # Regenerar capturas 390x844 en public/capturas/ sobre el baúl demo
```

---

## 8. Checklist de salida a producción (Go-Live)

- [ ] Repositorio independiente creado en GitHub y push de la rama `main` de `Memor_IA`.
- [ ] Proyecto creado en Vercel conectado al repositorio de `Memor_IA`.
- [ ] Variables de entorno cargadas en Vercel con clave nueva/rotada de AI Studio (`SPONSORED_*` + `NEXT_PUBLIC_LOCAL_MODEL_ID`).
- [ ] Registro DNS `CNAME` `memoria` → `cname.vercel-dns.com` activo con HTTPS.
- [ ] Verificar `https://memoria.aichemist.solutions/manifest.webmanifest` y cabeceras CSP / `Referrer-Policy: no-referrer`.
- [ ] Correr Lighthouse móvil sobre producción (objetivo: Accesibilidad ≥ 95, Buenas prácticas ≥ 95, PWA instalable).
- [ ] Integrar `aichemist-memoria-tutorial/` en `aichemist.solutions/memoria` con logo oficial, email del piloto y enlace al repositorio, y enlazar desde el Home de `aichemist.solutions`.
