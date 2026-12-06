// AI Academy (#/ai-academy): catálogo, unidad con cuestionario, menú, portada y progreso en la cuenta.
// La auditoría WCAG de sus páginas está en a11y.spec.js.
const fs = require("node:fs");
const path = require("node:path");
const { test, expect, uniqueEmail } = require("./fixtures");

const API = "http://127.0.0.1:8000";
const PASSWORD = "contraseña-segura";
const course = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "frontend", "data", "ai-academy", "course.json"), "utf8"));
const total = course.units.length;

async function answer(page, unit, { wrong = 0 } = {}) {
  for (const [i, question] of unit.quiz.entries()) {
    const value = i < wrong ? (question.answer + 1) % question.options.length : question.answer;
    await page.locator(`input[name="aia-q-${i}"][value="${value}"]`).check();
  }
  await page.getByRole("button", { name: "Corregir cuestionario" }).click();
}

test("el menú y la portada llevan a AI Academy, que lista sus unidades", async ({ page }) => {
  await page.goto("/#/portada");
  await page.locator("#lp-rutas").getByRole("link", { name: /Ver el curso.*AI Academy/ }).click();
  await expect(page).toHaveURL(/#\/ai-academy$/);
  await expect(page.locator("#ai-academy-title")).toHaveText(course.title);
  await expect(page).toHaveTitle("AI Academy · Python Learning Dashboard");
  await expect(page.locator(".aia-unit")).toHaveCount(total);
  await expect(page.locator(".aia-progress-label")).toHaveText(`0 de ${total} unidades completadas · 0%`);
  await expect(page.locator('.site-nav a[data-nav="ai-academy"]')).toHaveAttribute("aria-current", "page");
  // Ninguna llamada a servicios de IA de pago al abrir el curso
  const requests = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.locator(".aia-unit").first().click();
  await expect(page).toHaveURL(/#\/ai-academy\/unidad-01$/);
  expect(requests.filter((url) => /openai|anthropic/.test(url))).toEqual([]);
});

test("una unidad se completa solo con el cuestionario superado y el progreso se ve en el curso", async ({ page }) => {
  const unit = course.units[0];
  await page.goto(`/#/ai-academy/${unit.id}`);
  await expect(page.getByRole("heading", { level: 1, name: unit.title })).toBeVisible();
  await expect(page).toHaveTitle(`Unidad 1 · AI Academy · Python Learning Dashboard`);
  const complete = page.getByRole("button", { name: "Marcar unidad como completada" });
  await expect(complete).toBeDisabled();

  await page.getByRole("button", { name: "Corregir cuestionario" }).click();
  await expect(page.locator(".aia-quiz-result")).toContainText("Responde las 3 preguntas");
  await answer(page, unit, { wrong: 2 });
  await expect(page.locator(".aia-quiz-result")).toContainText("1/3");
  await expect(complete).toBeDisabled();
  await answer(page, unit);
  await expect(page.locator(".aia-quiz-result")).toContainText("3/3");
  await complete.click();
  await expect(page.getByRole("button", { name: "Marcar como pendiente" })).toBeFocused();

  await page.getByRole("link", { name: "← Volver a AI Academy" }).click();
  await expect(page.locator(".aia-progress-label")).toHaveText(`1 de ${total} unidades completadas · ${Math.round(100 / total)}%`);
  await page.reload();
  await expect(page.locator(".aia-unit.is-done")).toHaveCount(1);
});

test("una unidad que no existe lo dice y enlaza al curso", async ({ page }) => {
  await page.goto("/#/ai-academy/unidad-99");
  await expect(page.locator("#ai-academy-title")).toHaveText("Unidad no encontrada");
  await expect(page.getByRole("link", { name: "Volver a AI Academy" })).toHaveAttribute("href", "#/ai-academy");
});

test("el progreso se guarda en la cuenta y vuelve tras cerrar sesión", async ({ page, request }) => {
  const email = uniqueEmail();
  await request.post(`${API}/api/v1/auth/register`, { data: { email, password: PASSWORD, display_name: "Ana", accept_privacy: true } });
  const token = (await (await request.post(`${API}/api/v1/auth/login`, { form: { username: email, password: PASSWORD } })).json()).access_token;
  const headers = { Authorization: `Bearer ${token}` };
  const login = async () => {
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await page.locator("#login-form").getByLabel("Email").fill(email);
    await page.locator("#login-form").getByLabel("Contraseña").fill(PASSWORD);
    await page.locator("#login-form").getByRole("button", { name: "Entrar" }).click();
    await expect(page.locator("#account-label")).toHaveText("Ana");
  };

  const unit = course.units[1];
  await page.goto(`/#/ai-academy/${unit.id}`);
  await login();
  await answer(page, unit);
  await page.getByRole("button", { name: "Marcar unidad como completada" }).click();
  await expect
    .poll(async () => (await (await request.get(`${API}/api/v1/course-state/aiacademy`, { headers })).json()).data.units?.[unit.id]?.done)
    .toBe(true);

  await page.locator("#account-button").click();
  await page.locator("#account-dialog").getByRole("button", { name: "Cerrar sesión" }).click();
  // Cerrar sesión recarga la página: el aviso sale después de recargar, así que ya no hay navegación en curso
  await expect(page.locator("#toast")).toContainText("Tus datos se han borrado de este navegador");
  await expect(page.locator("#account-label")).toHaveText("Iniciar sesión");
  expect(await page.evaluate(() => localStorage.getItem("pld:ai-academy:v1"))).toBeNull();

  await page.goto("/#/ai-academy");
  await login();
  await expect(page.locator(".aia-progress-label")).toHaveText(`1 de ${total} unidades completadas · ${Math.round(100 / total)}%`);
});

test("al entrar, el progreso de la cuenta se pinta sin borrar las respuestas aún sin corregir", async ({ page, request }) => {
  const email = uniqueEmail();
  await request.post(`${API}/api/v1/auth/register`, { data: { email, password: PASSWORD, display_name: "Ana", accept_privacy: true } });
  const token = (await (await request.post(`${API}/api/v1/auth/login`, { form: { username: email, password: PASSWORD } })).json()).access_token;
  const unit = course.units[2];
  // La cuenta ya tiene la unidad completada desde otro dispositivo
  await request.put(`${API}/api/v1/course-state/aiacademy`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { data: { v: 1, units: { [unit.id]: { done: true, at: new Date().toISOString() } }, quiz: { [unit.id]: { score: 3, at: new Date().toISOString() } } }, version: 0 },
  });

  await page.goto(`/#/ai-academy/${unit.id}`);
  await page.locator('input[name="aia-q-0"][value="1"]').check();
  await page.locator('input[name="aia-q-1"][value="2"]').check();
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.locator("#login-form").getByLabel("Email").fill(email);
  await page.locator("#login-form").getByLabel("Contraseña").fill(PASSWORD);
  await page.locator("#login-form").getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("button", { name: "Marcar como pendiente" })).toBeVisible();
  await expect(page.locator('input[name="aia-q-0"][value="1"]')).toBeChecked();
  await expect(page.locator('input[name="aia-q-1"][value="2"]')).toBeChecked();
});
