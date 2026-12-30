// AI Academy (#/ai-academy): catálogo, temario de un curso, lección con quiz, menú, portada y progreso en
// la cuenta. La auditoría WCAG de sus páginas está en a11y.spec.js.
const { test, expect, uniqueEmail } = require("./fixtures");

const API = "http://127.0.0.1:8000";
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

const savedLessons = async (request, headers) =>
  (await (await request.get(`${API}/api/v1/course-state/aiacademy`, { headers })).json()).data.lessons ?? {};

test("la portada y el menú llevan al catálogo, que se puede buscar", async ({ page }) => {
  await page.goto("/#/portada");
  await page.locator("#lp-rutas").getByRole("link", { name: /Ver la academia.*AI Academy/ }).click();
  await expect(page).toHaveURL(/#\/ai-academy$/);
  await expect(page.locator("#ai-academy-title")).toHaveText("AI Academy");
  await expect(page).toHaveTitle("AI Academy · Python Learning Dashboard");
  await expect(page.locator(".ai-course-card")).toHaveCount(20);
  await expect(page.locator(".ai-track-card")).toHaveCount(5);
  await expect(page.locator('.site-nav a[data-nav="ai-academy"]')).toHaveAttribute("aria-current", "page");

  await page.getByLabel("Buscar curso").fill("zzzz");
  await expect(page.locator(".ai-course-card:visible")).toHaveCount(0);
  await expect(page.locator("#ai-course-empty")).toBeVisible();
  await page.getByLabel("Buscar curso").fill("Fundamentos de Inteligencia");
  await expect(page.locator(".ai-course-card:visible")).toHaveCount(1);
});

test("el catálogo distingue los cursos con lecciones de los que solo tienen temario", async ({ page }) => {
  await page.goto("/#/ai-academy");
  const { ready, total } = await page.evaluate(async () => {
    const [{ AI_ACADEMY_COURSES, aiCourseLessons }, { AI_LESSONS }] = await Promise.all([import("/js/ai-academy-data.js"), import("/js/ai-academy-lessons.js")]);
    const withLessons = AI_ACADEMY_COURSES.filter((course) => aiCourseLessons(course).some((lesson) => AI_LESSONS[lesson.id]));
    return { ready: withLessons.map((course) => course.title), total: AI_ACADEMY_COURSES.length };
  });
  const card = (state) => page.locator(".ai-course-card").filter({ has: page.locator(".ai-course-state", { hasText: state }) });
  await expect(card("Disponible").getByRole("heading")).toHaveText(ready);
  await expect(card("En preparación")).toHaveCount(total - ready.length);
  await expect(page.locator(".ai-academy-hero__stats")).toContainText(new RegExp(`${ready.length}\\s*cursos? disponibles?\\s*${total - ready.length}\\s*en preparación`));

  await card("Disponible").first().getByRole("link", { name: "Ver curso" }).click();
  await expect(page.locator(".ai-academy-note")).toContainText("Curso disponible.");
  await page.goto("/#/ai-academy/curso/ai-02");
  await expect(page.locator(".ai-academy-note")).toContainText("Curso en preparación.");
});

test("un tema marcado en el temario cuenta en el curso y sigue tras recargar", async ({ page }) => {
  await page.goto("/#/ai-academy/curso/ai-02");
  await expect(page.locator("#ai-academy-title")).toBeVisible();
  await expect(page).toHaveTitle(/· AI Academy · Python Learning Dashboard$/);
  const first = page.locator("[data-ai-lesson]").first();
  await first.check();
  await expect(page.locator("#ai-course-progress-text")).toHaveText(/^1 de \d+ temas marcados como completados$/);
  await expect(page.locator("[data-ai-lesson]").first()).toBeFocused(); // el repintado no pierde el foco
  await page.reload();
  await expect(page.locator("[data-ai-lesson]").first()).toBeChecked();
  await page.getByRole("button", { name: "Reiniciar progreso del curso" }).click();
  await expect(page.locator("#ai-course-progress-text")).toHaveText(/^0 de \d+ temas/);
});

test("una lección escrita se completa solo tras acertar el quiz", async ({ page }) => {
  const lesson = await page.goto("/").then(() => page.evaluate(async () => (await import("/js/ai-academy-lessons.js")).AI_LESSONS["ai-01-l1"]));
  await page.goto("/#/ai-academy/leccion/ai-01-l1");
  await expect(page.locator("#ai-academy-title")).toHaveText(lesson.title);
  const complete = page.getByRole("button", { name: "Marcar lección como completada" });
  await expect(complete).toBeDisabled();
  const wrong = (lesson.quiz.answer + 1) % lesson.quiz.options.length;
  await page.locator(`#ai-answer-${wrong}`).check();
  await page.getByRole("button", { name: "Comprobar respuesta" }).click();
  await expect(page.locator("#ai-quiz-feedback")).toContainText("No es correcta");
  await expect(complete).toBeDisabled();
  await page.locator(`#ai-answer-${lesson.quiz.answer}`).check();
  await page.getByRole("button", { name: "Comprobar respuesta" }).click();
  await expect(page.locator("#ai-quiz-feedback")).toContainText("Respuesta correcta");
  await complete.click();
  await expect(page.locator("#ai-lesson-done")).toBeFocused();
  await page.goto("/#/ai-academy/curso/ai-01");
  await expect(page.locator("#ai-check-ai-01-l1")).toBeChecked();
});

test("una ruta que no existe lo dice y enlaza al catálogo", async ({ page }) => {
  await page.goto("/#/ai-academy/curso/ai-99");
  await expect(page.locator("#ai-academy-title")).toHaveText("Página no encontrada");
  await expect(page.getByRole("link", { name: "Volver a AI Academy" })).toHaveAttribute("href", "#/ai-academy");
});

test("el progreso de la primera versión (solo en el navegador) se migra y se sube a la cuenta", async ({ page, request }) => {
  const { email, headers } = await account(request);
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.setItem("pld:ai-academy:progress", JSON.stringify({ "ai-02": ["ai-02-l1", "ai-02-l2"] }));
      sessionStorage.setItem("seeded", "1");
    }
  });
  await page.goto("/#/ai-academy/curso/ai-02");
  await expect(page.locator("#ai-course-progress-text")).toHaveText(/^2 de \d+ temas/);
  await login(page, email);
  await expect.poll(async () => Object.keys(await savedLessons(request, headers)).sort()).toEqual(["ai-02-l1", "ai-02-l2"]);
  expect(await page.evaluate(() => localStorage.getItem("pld:ai-academy:progress"))).toBeNull();
});

test("el progreso sigue en la cuenta tras cerrar sesión, y al entrar no borra lo marcado en el quiz", async ({ page, request }) => {
  const { email, headers } = await account(request);
  await page.goto("/#/ai-academy/curso/ai-03");
  await login(page, email);
  await page.locator("[data-ai-lesson]").first().check();
  await expect.poll(async () => Object.values(await savedLessons(request, headers)).filter((x) => x.done).length).toBe(1);

  await page.locator("#account-button").click();
  await page.locator("#account-dialog").getByRole("button", { name: "Cerrar sesión" }).click();
  // Cerrar sesión recarga la página: el aviso sale después de recargar, así que ya no hay navegación en curso
  await expect(page.locator("#toast")).toContainText("Tus datos se han borrado de este navegador");
  expect(await page.evaluate(() => localStorage.getItem("pld:ai-academy:v1"))).toBeNull();

  // En una lección, con una respuesta elegida, entrar trae el progreso y repinta sin perder la respuesta
  await page.goto("/#/ai-academy/leccion/ai-01-l2");
  await page.locator("#ai-answer-1").check();
  // login() termina al ver el nombre; hay que esperar a que la fusión con la cuenta guarde el progreso
  // y repinte la lección (el quiz de antes desaparece del DOM)
  const before = await page.locator("#ai-answer-1").elementHandle();
  await login(page, email);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("pld:ai-academy:v1") ?? "")).toContain('"ai-03-');
  await expect.poll(() => before.evaluate((el) => el.isConnected)).toBe(false);
  await expect(page.locator("#ai-answer-1")).toBeChecked();
  await page.goto("/#/ai-academy/curso/ai-03");
  await expect(page.locator("[data-ai-lesson]").first()).toBeChecked();
});
