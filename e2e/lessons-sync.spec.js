// Lecciones completadas (/api/v1/progress/import): lo que cambia mientras la cuenta responde no se pierde.
const { test, expect, uniqueEmail } = require("./fixtures");

const API = "http://127.0.0.1:8012";
const PASSWORD = "contraseña-segura";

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

// La lista de lecciones que devuelve la cuenta sustituía a la local: lo completado mientras llegaba se perdía
test("una lección completada mientras se sincroniza la cuenta no se pierde", async ({ page, request }) => {
  const { email, headers } = await account(request);
  await request.put(`${API}/api/v1/progress/tipos`, { headers });
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route(`${API}/api/v1/progress/import`, async (route) => {
    const response = await route.fetch(); // la cuenta responde con lo que tenía…
    await held; // …y mientras llega la respuesta el alumno completa otra lección
    await route.fulfill({ response });
  });
  await page.goto("/#/leccion/variables");
  await login(page, email);
  // El diálogo de la cuenta sigue abierto hasta que termina la sincronización: se cierra para seguir estudiando
  await page.keyboard.press("Escape");
  await page.locator("#tab-practice").click();
  await page.getByRole("button", { name: "Marcar como completada" }).click();
  release();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("pld:completed")).sort())).toEqual(["tipos", "variables"]);
  await expect(page.getByRole("button", { name: "Marcar como pendiente" })).toBeVisible();
});

test("si la cuenta falla al sincronizar las lecciones, se puede entrar y se reintenta", async ({ page, request }) => {
  const { email, headers } = await account(request);
  let failures = 0;
  await page.route(`${API}/api/v1/progress/import`, async (route) => {
    if (failures > 0) return route.continue();
    failures += 1;
    return route.fulfill({ status: 503, contentType: "application/json", body: '{"detail":"Servidor despertando"}' });
  });
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) localStorage.setItem("pld:completed", '["variables"]');
    sessionStorage.setItem("seeded", "1");
  });
  await page.goto("/#/leccion/variables");
  await login(page, email);
  await expect(page.locator("#account-dialog")).toBeHidden();
  await expect
    .poll(async () => (await (await request.get(`${API}/api/v1/progress`, { headers })).json()).map((item) => item.lesson_slug), { timeout: 20_000 })
    .toEqual(["variables"]);
});
