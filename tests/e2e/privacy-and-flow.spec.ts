import { expect, test } from "@playwright/test";

// PNG mínimo válido de 1x1 píxel para probar carga local sin archivos externos
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const TINY_PNG_BUFFER = Buffer.from(TINY_PNG_BASE64, "base64");

test.describe("Memor_IA — Privacidad de red, flujo principal y accesibilidad", () => {
  test("no realiza peticiones a terceros y expone manifest PWA válido", async ({
    page,
    request,
  }) => {
    const externalRequests: string[] = [];

    page.on("request", (req) => {
      const url = new URL(req.url());
      if (url.origin !== "http://127.0.0.1:3000" && url.protocol.startsWith("http")) {
        externalRequests.push(req.url());
      }
    });

    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "es-AR");
    await expect(page.locator("h1")).toBeVisible();

    // Verificar tamaño de fuente base >= 20 px
    const bodyFontSize = await page.evaluate(() =>
      Number.parseFloat(getComputedStyle(document.body).fontSize),
    );
    expect(bodyFontSize).toBeGreaterThanOrEqual(20);

    // Verificar que el botón principal cumple área táctil >= 56 px
    const primaryBtn = page.getByRole("button", { name: "Empezar" });
    const box = await primaryBtn.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(56);

    // Verificar cero peticiones salientes a dominios de terceros
    expect(externalRequests).toEqual([]);

    // Verificar manifest PWA
    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.ok()).toBe(true);
    const manifest = (await manifestRes.json()) as {
      name: string;
      display: string;
      icons: unknown[];
    };
    expect(manifest.name).toBe("Memor_IA");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
  });

  test("flujo completo en modo patrocinado: nunca envía datos de imagen a /api/infer", async ({
    page,
  }) => {
    const inferPayloads: string[] = [];
    const externalRequests: string[] = [];

    page.on("request", (req) => {
      const url = new URL(req.url());
      if (url.origin !== "http://127.0.0.1:3000" && url.protocol.startsWith("http")) {
        externalRequests.push(req.url());
      }
    });

    await page.route("**/api/infer", async (route) => {
      const req = route.request();
      if (req.method() === "POST") {
        const body = req.postData() ?? "";
        inferPayloads.push(body);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            text: "¡Qué lindo recuerdo en Mendoza! ¿Qué es lo que más disfrutaste de ese viaje?",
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

    // 1. Onboarding en 3 pasos
    await page.goto("/bienvenida");
    await page.getByRole("button", { name: "Siguiente" }).click();
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.getByPlaceholder("Por ejemplo: María").fill("María");
    await page.getByRole("button", { name: "Empezar a armar el baúl" }).click();

    // 2. Agregar recuerdo en /baul/nuevo
    await expect(page).toHaveURL(/\/baul\/nuevo/);
    await page.locator('input[type="file"]').setInputFiles({
      name: "mendoza.png",
      mimeType: "image/png",
      buffer: TINY_PNG_BUFFER,
    });

    await page.getByRole("button", { name: "+ Sumar persona" }).click();
    await page.getByPlaceholder("Ej.: Luci, mi hermano Jorge").fill("Luci, mi hermano Jorge");
    await page.getByRole("button", { name: "Sumar" }).click();
    await page.getByLabel("¿Dónde fue?").fill("Mendoza");
    await page.getByLabel("¿Cuándo, más o menos?").fill("2002");
    await page.getByRole("button", { name: "Guardar recuerdo" }).click();

    // 3. Ver el recuerdo en /baul
    await expect(page).toHaveURL(/\/baul$/);
    await expect(page.getByText("Mendoza, 2002")).toBeVisible();

    // 4. Iniciar sesión desde Inicio
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "¡Hola, María!" })).toBeVisible();
    await page.getByRole("button", { name: "Empezar" }).click();

    // 5. Responder en Recuerdo del día
    await expect(page).toHaveURL(/\/sesion/);
    await expect(page.getByText("Recuerdo del día")).toBeVisible();

    const preferWrite = page.getByRole("button", { name: "Prefiero escribir" });
    if (await preferWrite.isVisible().catch(() => false)) {
      await preferWrite.click();
    }

    await page.getByPlaceholder("Escribí tu respuesta acá...").fill("La pasamos hermoso con mi familia.");
    await page.getByRole("button", { name: "Enviar" }).click();

    await expect(
      page.getByText("¡Qué lindo recuerdo en Mendoza! ¿Qué es lo que más disfrutaste de ese viaje?"),
    ).toBeVisible();

    // Verificar privacidad estricta: cero peticiones a terceros y cero imágenes en /api/infer
    expect(externalRequests).toEqual([]);
    expect(inferPayloads.length).toBeGreaterThanOrEqual(1);
    for (const payload of inferPayloads) {
      expect(payload).not.toContain("data:image");
      expect(payload).not.toContain("base64");
      expect(payload).not.toContain(TINY_PNG_BASE64);
    }
  });

  test("accesibilidad básica en /acerca, /ajustes, /progreso y /ui", async ({
    page,
  }) => {
    for (const route of ["/acerca", "/ajustes", "/progreso", "/ui"]) {
      await page.goto(route);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("a.skip-link")).toHaveAttribute(
        "href",
        "#contenido-principal",
      );
      // Ninguna imagen sin atributo alt
      const imagesWithoutAlt = await page.locator("img:not([alt])").count();
      expect(imagesWithoutAlt).toBe(0);
    }
  });
});

