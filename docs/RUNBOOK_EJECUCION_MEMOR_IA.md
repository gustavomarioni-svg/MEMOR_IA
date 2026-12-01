# Memor_IA — Runbook de ejecución y despliegue

> Guía operativa para que el desarrollador ejecute, verifique, despliegue y conecte **Memor_IA** (`memoria.aichemist.solutions`) una vez que **aichemist.solutions** esté actualizada.

---

## 1. Prerrequisitos y ejecución en local

- **Node.js:** `20+` (probado con Node 24)
- **npm:** `10+`

### 1.1 Instalación y variables de entorno
```bash
npm install
cp .env.example .env.local
```

Editar `.env.local` (ignorado por `.gitignore`, nunca commitear) con el proveedor de inferencia elegido:

- **Opción recomendada — Google AI Studio (`gemini-3.5-flash-lite`):**
  ```env
  SPONSORED_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
  SPONSORED_API_KEY=TU_CLAVE_DE_AI_STUDIO
  SPONSORED_MODEL=gemini-3.5-flash-lite
  SPONSORED_DAILY_LIMIT=30
  NEXT_PUBLIC_LOCAL_MODEL_ID=Qwen2.5-1.5B-Instruct-q4f16_1-MLC
  ```
- **Alternativa open-weight en AI Studio (`gemma-4-26b-a4b-it`):** cambiar únicamente `SPONSORED_MODEL=gemma-4-26b-a4b-it`.
- **Alternativa 100 % local en el equipo con Ollama:**
  ```env
  SPONSORED_BASE_URL=http://127.0.0.1:11434/v1
  SPONSORED_API_KEY=ollama
  SPONSORED_MODEL=gemma3:4b
  ```

### 1.2 Levantar en local y probar `/api/infer`
```bash
npm run dev
```

Verificar en otra terminal que el proxy de inferencia solo-texto responde correctamente:
```bash
# 1. Disponibilidad del modo patrocinado
curl -s http://127.0.0.1:3000/api/infer
# Esperado: {"available":true}

# 2. Smoke test de conversación (solo texto)
curl -s -X POST http://127.0.0.1:3000/api/infer \
  -H "Content-Type: application/json" \
  -d '{"system":"Sos el Compañero de Memor_IA. Usá español rioplatense con voseo, máximo 2 oraciones cortas y una sola pregunta.","messages":[{"role":"user","content":"Esta foto fue en Colonia en 2022, fuimos a cenar frente al agua."}],"maxTokens":140}'
# Esperado: HTTP 200 con {"text":"..."} en español rioplatense
```

---

## 2. Verificación técnica completa antes de desplegar

Detener `npm run dev` si está corriendo y ejecutar la batería completa:

```bash
npm run typecheck    # Verificación estricta de TypeScript (tsc --noEmit)
npm run lint         # ESLint sin errores ni advertencias
npm test             # Vitest: 27 pruebas unitarias en 8 archivos
npm run build        # Compilación de producción (16 rutas)
npm run test:e2e     # Playwright: 3 pruebas (privacidad de red, flujo completo y accesibilidad)
```

> **Importante:** la prueba E2E de Playwright confirma que no existen peticiones a dominios de terceros y que ninguna petición a `/api/infer` incluye datos de imagen.

---

## 3. Publicación del repositorio y despliegue en Vercel (`memoria.aichemist.solutions`)

### 3.1 Primer commit y push en GitHub
El repositorio ya fue inicializado en la rama `main` con los archivos en staging. Verificar que **no** estén incluidos `.env.local` ni `public/tutorial-screens/` antes de commitear:

```bash
git status --short
git config user.name "Tu Nombre"
git config user.email "tu@email.com"
git commit -m "feat: Memor_IA Fase 1 — prototipo local listo para despliegue"
git remote add origin https://github.com/ORG/memor-ia.git
git push -u origin main
```

### 3.2 Proyecto en Vercel
1. En **Vercel → Add New Project**, importar el repositorio `memor-ia` (mantener defaults de Next.js: `npm install`, `npm run build`, `.next`).
2. En **Settings → Environment Variables**, cargar las 5 variables definidas en `.env.example` usando una **API Key nueva/rotada generada específicamente para producción** en Google AI Studio:
   - `SPONSORED_BASE_URL` = `https://generativelanguage.googleapis.com/v1beta/openai`
   - `SPONSORED_API_KEY` = *(clave nueva de producción)*
   - `SPONSORED_MODEL` = `gemini-3.5-flash-lite`
   - `SPONSORED_DAILY_LIMIT` = `30`
   - `NEXT_PUBLIC_LOCAL_MODEL_ID` = `Qwen2.5-1.5B-Instruct-q4f16_1-MLC`
3. Lanzar el deploy de producción.

### 3.3 Dominio y DNS (`memoria.aichemist.solutions`)
1. En Vercel → **Settings → Domains** → agregar `memoria.aichemist.solutions`.
2. En el panel DNS de `aichemist.solutions`, crear el registro:
   ```text
   Tipo:   CNAME
   Nombre: memoria
   Valor:  cname.vercel-dns.com
   TTL:    Auto / 300
   ```
3. Esperar a que Vercel emita el certificado HTTPS (obligatorio para Service Worker, WebGPU, cámara y micrófono).

---

## 4. Activación del vínculo desde `aichemist.solutions` (ya actualizada)

Una vez que `https://memoria.aichemist.solutions` responda en producción, revisar estos 4 puntos en la página tutorial `aichemist.solutions/memoria` (armada desde `aichemist-memoria-tutorial/`):

1. **Logo oficial de AiCHEMIST:** verificar que el recuadro de marcador fue reemplazado por el archivo oficial SVG/PNG.
2. **Botón principal (`PROBAR MEMOR_IA ↗`):** verificar que apunta a `https://memoria.aichemist.solutions` (`target="_blank" rel="noopener noreferrer"`).
3. **Botón de piloto (`SUMARME AL PILOTO`):** verificar que el `mailto:` apunta al correo real del equipo.
4. **Botón de código (`VER EL CÓDIGO ↗`):** verificar que apunta a la URL exacta del repositorio público Apache-2.0.

---

## 5. Smoke tests post-despliegue en producción

Ejecutar sobre `https://memoria.aichemist.solutions`:

```bash
# 1. Inferencia habilitada
curl -s https://memoria.aichemist.solutions/api/infer
# Esperado: {"available":true}

# 2. Manifest PWA válido
curl -s -o /dev/null -w "HTTP %{http_code}\n" https://memoria.aichemist.solutions/manifest.webmanifest
# Esperado: HTTP 200

# 3. Cabeceras de seguridad y privacidad
curl -sI https://memoria.aichemist.solutions | grep -iE "content-security-policy|referrer-policy|x-frame-options"
# Esperado: CSP estricta + Referrer-Policy: no-referrer + X-Frame-Options: DENY
```

### Prueba manual en celular real (Android Chrome + iOS Safari)
1. Abrir `https://memoria.aichemist.solutions/bienvenida` y tocar **"Probar con recuerdos de ejemplo"**.
2. En Inicio (`/`), tocar **Empezar** y completar una sesión de **Recuerdo del día** + **Quiz de hitos** + **Cierre**.
3. En `/ajustes` → **"Qué hizo la app"**, comprobar el registro local de `companero`, `verificador` y `guardian`.
4. Instalar la app como PWA desde el menú del navegador, activar modo avión y comprobar que el shell abre sin conexión.
5. Correr **Lighthouse móvil** en Chrome DevTools (objetivo: Accesibilidad ≥ 95, Buenas prácticas ≥ 95, PWA instalable).

---

## 6. Resolución rápida de problemas frecuentes

| Situación | Causa probable | Solución |
| --- | --- | --- |
| `GET /api/infer` devuelve `{"available":false}` o `POST` devuelve `503` | Faltan variables `SPONSORED_*` o no se reinició/redeployó tras configurarlas | Revisar `SPONSORED_BASE_URL`, `SPONSORED_API_KEY` y `SPONSORED_MODEL` en `.env.local` o Vercel y reiniciar/redeployar |
| `POST /api/infer` devuelve `429 DAILY_LIMIT_REACHED` | Se alcanzó `SPONSORED_DAILY_LIMIT` para ese dispositivo en el día | Subir `SPONSORED_DAILY_LIMIT` en variables de entorno o pasar a **Modo local (WebGPU)** / **Proveedor propio** en `/ajustes` |
| En local la app se ve sin estilos CSS (`404` en `layout.css`) | Se ejecutó `npm run build` mientras `npm run dev` estaba corriendo | Detener `npm run dev`, ejecutar `rm -rf .next` y volver a correr `npm run dev` |
| Cambio de modelo (Gemini ↔ Gemma 4 ↔ Ollama / Groq) | Se quiere probar otro modelo compatible con OpenAI | Modificar solo `SPONSORED_MODEL` (y `SPONSORED_BASE_URL`/`SPONSORED_API_KEY` si cambia de proveedor) sin tocar código; `/api/infer` ya adapta `reasoning_effort` y limpia bloques `<thought>`/`<think>` |
| Necesidad de regenerar capturas para la web o el deck | Cambios visuales en las pantallas | Con el servidor corriendo en `http://127.0.0.1:3000`, ejecutar `npm run capturas` |

---

> **Aviso:** Memor_IA es una herramienta de bienestar. No diagnostica, no es un tratamiento y no reemplaza la consulta con profesionales de la salud. Estado actual: prototipo construido y probado técnicamente; pendiente piloto con familias y revisión clínica.
