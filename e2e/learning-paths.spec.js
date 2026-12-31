// Rutas de aprendizaje (#/rutas, DEC-023): ordenan los cursos que ya existen y leen su progreso real.
const { AxeBuilder } = require("@axe-core/playwright");
const { test, expect, uniqueEmail } = require("./fixtures");

const API = "http://127.0.0.1:8000";
const PASSWORD = "contraseña-segura";
const step = (page, title) => page.locator(".path-step").filter({ has: page.getByRole("heading", { name: title }) });
const card = (page, title) => page.locator(".path-card").filter({ has: page.getByRole("heading", { name: title }) });

async function account(request) {
  const email = uniqueEmail();
  await request.post(`${API}/api/v1/auth/register`, { data: { email, password: PASSWORD, display_name: "Ana", accept_privacy: true } });
  const login = await request.post(`${API}/api/v1/auth/login`, { form: { username: email, password: PASSWORD } });
  return { email, headers: { Authorization: `Bearer ${(await login.json()).access_token}` } };
}

async function login(page, email) {
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.locator("#login-form").getByLabel("Email").fill(email);
  await page.locator("#login-form").getByLabel("Contraseña").fill(PASSWORD);
  await page.locator("#login-form").getByRole("button", { name: "Entrar" }).click();
  await expect(page.locator("#account-label")).toHaveText("Ana");
}

test("desde el menú se ven las seis rutas; seguir una la guarda y no quita el foco", async ({ page }) => {
  await page.goto("/#/aprender");
  await page.locator(".site-nav").getByRole("link", { name: "Rutas" }).click();
  await expect(page.locator("#paths-title")).toBeFocused();
  await expect(page.locator(".site-nav a[aria-current]")).toHaveAttribute("data-nav", "rutas");
  await expect(page.locator(".path-card")).toHaveCount(6);

  const follow = page.getByRole("button", { name: "Seguir esta ruta Python Developer" });
  await follow.click();
  await expect(page.getByRole("heading", { name: "Mis rutas" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Dejar esta ruta Python Developer" })).toBeFocused();

  await page.reload();
  await expect(card(page, "Python Developer")).toHaveAttribute("data-following", "true");
  await expect(page.locator(".path-card")).toHaveCount(6);
});

test("la vista no se vacía si el temario del PCAP llega después (causa del fallo del PR #229)", async ({ page }) => {
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route("**/data/lessons.json", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/#/rutas/excel-professional"); // esta ruta no necesita lessons.json
  await expect(page.locator("#paths-title")).toHaveText("Excel Professional");
  release();
  await expect(page.locator(".lesson[data-slug]")).toHaveCount(27); // el arranque ha terminado y repintado
  await page.waitForTimeout(500);
  await expect(page.locator("#paths-title")).toHaveText("Excel Professional");
  await expect(page.locator(".path-step")).toHaveCount(1);
});

test("el progreso es el de cada curso: completar una lección se ve en la ruta", async ({ page }) => {
  await page.goto("/#/rutas/web-developer");
  await expect(step(page, "JavaScript").locator(".path-step__value")).toHaveText("0 de 10 lecciones");
  await step(page, "JavaScript").getByRole("link").click();
  await expect(page).toHaveURL(/#\/daw\/js$/);
  await page.locator('#daw-view a[href*="/leccion/"]').first().click();
  await page.locator("[data-daw-complete]").click();

  await page.goto("/#/rutas/web-developer");
  await expect(step(page, "JavaScript").locator(".path-step__value")).toHaveText("1 de 10 lecciones");
  await expect(step(page, "JavaScript")).toHaveAttribute("data-status", "started");
  await expect(page.locator(".path-summary")).toHaveText("0 de 3 pasos hechos");
  // Y vale para todas las rutas que usan ese curso
  await page.goto("/#/rutas/daw-developer");
  await expect(step(page, "JavaScript").locator(".path-step__value")).toHaveText("1 de 10 lecciones");
});

test("marcar temas de AI Academy sin lección publicada no cuenta en la ruta", async ({ page }) => {
  await page.goto("/#/ai-academy/curso/ai-02");
  await page.locator("[data-ai-lesson]").first().check();
  await page.goto("/#/rutas/ai-engineer");
  await expect(step(page, "Fundamentos de Inteligencia Artificial").locator(".path-step__value")).toHaveText("0 de 8 lecciones");
  await expect(page.locator("#paths-view")).toContainText("19 de los 20 cursos de AI Academy");
});

test("si no se puede leer un curso se dice, sin afirmar un progreso", async ({ page }) => {
  await page.route("**/data/courses/js/lessons.json", (route) => route.abort());
  await page.goto("/#/rutas/web-developer");
  await expect(step(page, "JavaScript")).toHaveAttribute("data-status", "unknown");
  await expect(page.locator(".path-summary")).toContainText("No se pudo leer todo el progreso");
  await expect(step(page, "Lenguajes de marcas").locator(".path-step__value")).toHaveText("0 de 6 lecciones");
});

test("una ruta que no existe lo dice y deja volver", async ({ page }) => {
  await page.goto("/#/rutas/astronauta");
  await expect(page.locator("#paths-title")).toHaveText("No encontramos esta ruta");
  await page.getByRole("link", { name: "Ver las rutas de aprendizaje" }).click();
  await expect(page.locator(".path-card")).toHaveCount(6);
});

test("las rutas que sigues van con la cuenta: se suben, se borran del navegador al salir y vuelven al entrar", async ({ page, request }) => {
  const { email, headers } = await account(request);
  const saved = async () => (await (await request.get(`${API}/api/v1/course-state/paths`, { headers })).json()).data.paths ?? {};
  await page.goto("/#/rutas");
  await page.getByRole("button", { name: "Seguir esta ruta Cybersecurity" }).click(); // antes de tener sesión
  await login(page, email);
  await expect.poll(async () => (await saved()).cybersecurity?.active, { timeout: 15_000 }).toBe(true);

  await page.locator("#account-button").click();
  await Promise.all([page.waitForEvent("load"), page.locator("#logout-button").click()]);
  await expect(card(page, "Cybersecurity")).toHaveAttribute("data-following", "false");
  await login(page, email);
  await expect(card(page, "Cybersecurity")).toHaveAttribute("data-following", "true");
});

for (const colorScheme of ["light", "dark"]) {
  test(`índice y ruta sin infracciones WCAG en modo ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.addInitScript(() => localStorage.setItem("pld:paths", JSON.stringify({ v: 1, paths: { "python-developer": { active: true, at: "2026-12-30T10:00:00.000Z" } } })));
    for (const route of ["#/rutas", "#/rutas/ai-engineer", "#/rutas/python-developer"]) {
      await page.goto(`/${route}`);
      await expect(page.locator(".path-card, .path-step").first()).toBeVisible();
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`), route).toEqual([]);
    }
  });
}

test("en el móvil cabe sin desplazamiento horizontal", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const route of ["#/rutas", "#/rutas/daw-developer"]) {
    await page.goto(`/${route}`);
    await expect(page.locator(".path-card, .path-step").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), route).toBeLessThanOrEqual(0);
  }
});
