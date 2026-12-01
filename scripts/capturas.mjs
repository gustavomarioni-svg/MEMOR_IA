import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.CAPTURAS_BASE_URL || "http://127.0.0.1:3000";
const OUT_DIR = path.resolve(process.cwd(), "public/capturas");

fs.mkdirSync(OUT_DIR, { recursive: true });

async function run() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: "es-AR",
  });
  const page = await context.newPage();

  // Mock /api/infer solo-texto para capturas deterministas sin depender de red externa
  await page.route("**/api/infer", async (route) => {
    if (route.request().method() === "POST") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          text: "¡Qué linda tarde en Colonia! ¿Qué te hace sentir ese recuerdo?",
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ available: true }),
    });
  });

  // 1. Bienvenida paso 2 (privacidad)
  await page.goto(`${BASE_URL}/bienvenida`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, "bienvenida-privacidad.png") });

  // Volver al paso 1 y cargar baúl de demostración (solo ilustraciones public/demo/)
  await page.goto(`${BASE_URL}/bienvenida`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Probar con recuerdos de ejemplo" }).click();
  await page.waitForURL(`${BASE_URL}/`, { timeout: 15000 });
  await page.waitForTimeout(450);

  // 2. Inicio
  await page.screenshot({ path: path.join(OUT_DIR, "inicio.png") });

  // 3. Baúl
  await page.goto(`${BASE_URL}/baul`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT_DIR, "baul.png") });

  // 4. Agregar recuerdo
  await page.goto(`${BASE_URL}/baul/nuevo`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, "nuevo-recuerdo.png") });

  // 5. Sesión: Recuerdo del día
  await page.goto(`${BASE_URL}/sesion`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT_DIR, "recuerdo-del-dia.png") });

  // Responder 3 turnos para llegar al Quiz de hitos y al Cierre
  const preferWrite = page.getByRole("button", { name: "Prefiero escribir" });
  if (await preferWrite.isVisible().catch(() => false)) {
    await preferWrite.click();
  }

  const replies = [
    "Fuimos a cenar frente al agua. El cielo se puso todo dorado.",
    "Me acuerdo de lo tranquilo que estaba el río esa tarde.",
    "Fue una de las vacaciones más lindas que compartimos.",
  ];

  for (const reply of replies) {
    const box = page.getByPlaceholder("Escribí tu respuesta acá...");
    if (await box.isVisible().catch(() => false)) {
      await box.fill(reply);
      await page.getByRole("button", { name: "Enviar" }).click();
      await page.waitForTimeout(450);
    }
  }

  // Avanzar al Quiz de hitos
  const nextBtn = page.getByRole("button", { name: "Seguir" });
  if (await nextBtn.isVisible().catch(() => false)) {
    await nextBtn.click();
    await page.waitForTimeout(500);
    // Seleccionar la primera opción del quiz para mostrar feedback cálido
    const firstOpt = page.locator("section button").first();
    if (await firstOpt.isVisible().catch(() => false)) {
      await firstOpt.click();
      await page.waitForTimeout(350);
    }
    await page.screenshot({ path: path.join(OUT_DIR, "quiz-de-hitos.png") });

    // Avanzar al Cierre
    const finishBtn = page.getByRole("button", { name: "Seguir" });
    if (await finishBtn.isVisible().catch(() => false)) {
      await finishBtn.click();
      await page.waitForURL(/\/sesion\/cierre/, { timeout: 15000 });
      await page.waitForTimeout(550);
      await page.screenshot({ path: path.join(OUT_DIR, "cierre.png") });
    }
  }

  await browser.close();
  console.log(`Capturas generadas en ${OUT_DIR}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
