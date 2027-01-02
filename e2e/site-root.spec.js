// La web se sirve desde la raíz del dominio (docs/deployment/CUSTOM_DOMAIN_DEPLOYMENT.md): las páginas sueltas
// tienen que encontrar sus estilos y volver al inicio, también desde una dirección con varias carpetas.
const { test, expect } = require("./fixtures");

for (const path of ["/404.html", "/aviso-legal.html", "/privacidad.html"]) {
  test(`${path} carga sus estilos y enlaza al inicio`, async ({ page }) => {
    const failed = [];
    page.on("response", (response) => response.status() >= 400 && failed.push(response.url()));
    await page.goto(path);
    expect(await page.locator("body").evaluate((el) => getComputedStyle(el).getPropertyValue("--color-link").trim())).not.toBe("");
    expect(failed).toEqual([]);
    await page.locator('a[href="/"], a[href="./"]').first().click();
    await expect(page).toHaveURL(/#\/portada$/);
  });
}

test("la página de error usa rutas absolutas: se ve igual en /una/ruta/profunda", async ({ request }) => {
  const html = await (await request.get("/404.html")).text();
  for (const [, ref] of html.matchAll(/<link rel="(?:icon|stylesheet)" href="([^"]+)"/g)) {
    expect(ref).toMatch(/^\//);
    expect((await request.get(ref)).status(), ref).toBe(200);
  }
});
