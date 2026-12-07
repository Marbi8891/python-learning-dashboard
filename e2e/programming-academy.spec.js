// Academia de programación (#/academia, DEC-022): ruta full stack, módulo, lección con notas y quiz,
// espacio de entrega de proyectos, progreso guardado en la cuenta, competencias que solo suben con
// quizzes y proyectos, móvil y WCAG.
const fs = require("node:fs");
const path = require("node:path");
const AxeBuilder = require("@axe-core/playwright").default;
const { test, expect, uniqueEmail } = require("./fixtures");

const API = "http://127.0.0.1:8000";
const PASSWORD = "contraseña-segura";
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "frontend", "data", "academia", "programming.json"), "utf8"));
const foundations = catalog.modules.find((m) => m.id === "fs-fundamentos");
const first = foundations.lessons[0];
const LESSON = `/#/academia/full-stack/fs-fundamentos/${first.id}`;
const recetas = foundations.projects.find((p) => p.id === "fs1-p-recetas");
const PROJECT = `/#/academia/full-stack/fs-fundamentos/${recetas.id}`;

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

const savedDoc = async (request, headers) => (await (await request.get(`${API}/api/v1/course-state/academy`, { headers })).json()).data;

async function answerQuiz(page, questions, { wrong = 0 } = {}) {
  for (const [n, q] of questions.entries()) {
    const value = n < wrong ? (q.answer + 1) % q.options.length : q.answer;
    await page.locator(`input[name="q-${n}"][value="${value}"]`).check();
  }
  await page.getByRole("button", { name: "Corregir" }).click();
}

test("del menú a una lección: ruta, módulo, aviso de no afiliación y Excel sigue en su sitio", async ({ page }) => {
  await page.goto("/#/aprender");
  await page.getByRole("link", { name: "Academia de programación" }).click();
  await expect(page).toHaveURL(/#\/academia$/);
  await expect(page.locator("#pa-title")).toBeFocused();
  await expect(page.getByRole("link", { name: "Academia de programación" })).toHaveAttribute("aria-current", "page");
  // Otros itinerarios de la academia: Excel profesional, que conserva su ruta
  await expect(page.locator("#academy-view").getByRole("link", { name: "Excel profesional" })).toHaveAttribute("href", "#/academia/excel");

  await page.getByRole("button", { name: /Empezar «Desarrollo web full stack»/ }).click();
  await expect(page.locator("#academy-view").getByRole("link", { name: /Estudiar «Qué es el desarrollo web»/ })).toBeVisible();
  await page.locator("#academy-view").getByRole("link", { name: "Desarrollo web full stack" }).click();
  await expect(page.locator(".pa-module")).toHaveCount(8);
  await expect(page.locator('.pa-module[data-status="available"]')).toHaveCount(1);
  await expect(page.locator('.pa-module[data-status="planned"]')).toHaveCount(7);
  await expect(page.locator(".pa-notice").last()).toContainText("No está afiliada ni respaldada por The Odin Project");

  await page.locator(".pa-module").first().getByRole("link", { name: "Fundamentos" }).click();
  await expect(page.locator(".pa-lesson")).toHaveCount(11);
  await page.getByRole("link", { name: first.title }).click();
  await expect(page.locator("#pa-title")).toHaveText(first.title);
  // Los recursos de The Odin Project son enlaces externos con su licencia, nunca su texto
  const odin = page.locator('.pa-resources a[href^="https://www.theodinproject.com/lessons/"]').first();
  await expect(odin).toHaveAttribute("rel", "noopener noreferrer");
  await expect(odin).toHaveAttribute("target", "_blank");
  await expect(page.locator(".pa-resources li").first()).toContainText("CC BY-NC-SA 4.0");

  // #/academia/excel sigue siendo Excel profesional
  await page.goto("/#/academia/excel");
  await expect(page.locator("#excel-view")).toBeVisible();
  await expect(page.locator("#academy-view")).toBeHidden();
});

test("lección: quiz corregido con explicaciones, notas que se guardan solas y completar", async ({ page }) => {
  await page.goto(LESSON);
  await expect(page.locator("#pa-title")).toHaveText(first.title);
  await answerQuiz(page, first.quiz, { wrong: 2 });
  await expect(page.locator(".pa-quiz-result")).toContainText("2 de 4 aciertos (50 %)");
  await expect(page.locator(".pa-quiz-result")).toBeFocused();
  await expect(page.locator('.pa-feedback[data-ok="false"]')).toHaveCount(2);
  await answerQuiz(page, first.quiz);
  await expect(page.locator(".pa-quiz-result")).toContainText("4 de 4 aciertos (100 %). Aprobado.");

  // Una nota con HTML se guarda como texto y nunca se interpreta
  const note = "<img src=x onerror=window.__xss=1> mi resumen";
  await page.getByLabel(/Solo para ti/).fill(note);
  await expect(page.locator("#pa-note-state")).toHaveText("Nota guardada.");
  await page.getByRole("button", { name: "Marcar como completada" }).click();
  await expect(page.locator(".pa-status")).toHaveText("Lección completada.");
  await expect(page.getByRole("button", { name: "Marcar como pendiente" })).toBeFocused();

  await page.reload();
  await expect(page.locator("#pa-note")).toHaveValue(note);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  await expect(page.locator(".pa-status")).toHaveText("Lección completada.");

  // Competencias: la de este quiz avanza; las de lecciones solo marcadas, no
  await page.goto("/#/academia/competencias");
  const skill = (name) => page.getByRole("heading", { level: 3, name: new RegExp(`^${name}`) }).locator(".pa-badge");
  await expect(skill("Cómo funciona la web")).toHaveText("En progreso");
  await expect(skill("HTML semántico")).toHaveText("Sin empezar");
  await page.goto("/#/academia/progreso");
  await expect(page.locator(".pa-history li").first()).toContainText(first.title);
});

test("el progreso, las notas y los quizzes se guardan en la cuenta y vuelven tras cerrar sesión", async ({ page, request }) => {
  const { email, headers } = await account(request);
  await page.goto(LESSON);
  await login(page, email);
  await answerQuiz(page, first.quiz);
  await page.getByLabel(/Solo para ti/).fill("nota en la cuenta");
  await page.getByRole("button", { name: "Marcar como completada" }).click();
  await expect
    .poll(async () => {
      const doc = await savedDoc(request, headers);
      return [Boolean(doc.lessons?.[first.id]?.done), doc.notes?.[first.id]?.text, doc.quizzes?.[first.id]?.at(-1)?.score];
    })
    .toEqual([true, "nota en la cuenta", 1]);

  await page.locator("#account-button").click();
  await page.locator("#account-dialog").getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.locator("#account-label")).toHaveText("Iniciar sesión");
  // Cerrar sesión recarga la página: se espera a que termine antes de leer el almacenamiento
  await expect.poll(() => page.evaluate(() => localStorage.getItem("pld:academy")).catch(() => "recargando")).toBeNull();

  await page.goto(LESSON);
  await login(page, email);
  await expect(page.locator(".pa-status")).toHaveText("Lección completada.");
  await expect(page.locator("#pa-note")).toHaveValue("nota en la cuenta");
});

test("módulo: superado solo con lecciones, quizzes, proyectos y evaluación; ruta inexistente da 404", async ({ page }) => {
  // Todo hecho salvo la evaluación del módulo
  await page.addInitScript(({ ids, projects }) => {
    if (localStorage.getItem("pld:academy")) return;
    const at = "2026-12-06T10:00:00.000Z";
    const doc = { v: 1, roadmaps: { active: ["full-stack"], at }, lessons: {}, notes: {}, quizzes: {}, projects: {} };
    for (const id of ids) {
      doc.lessons[id] = { done: at, at };
      doc.quizzes[id] = [{ score: 1, at }];
    }
    for (const p of projects)
      doc.projects[p.id] = {
        checks: p.requirements.map((r) => r.id),
        repo: `https://github.com/ana/${p.id}`,
        demo: p.demo ? `https://ana.github.io/${p.id}/` : "",
        rubric: Object.fromEntries(p.rubric.map((c) => [c.id, 2])),
        delivered: at,
        at,
      };
    localStorage.setItem("pld:academy", JSON.stringify(doc));
  }, { ids: foundations.lessons.map((l) => l.id), projects: foundations.projects });
  await page.goto("/#/academia/full-stack/fs-fundamentos");
  await expect(page.locator(".pa-hero .pa-badge")).toHaveText("En curso");
  await answerQuiz(page, foundations.test.questions, { wrong: 4 });
  await expect(page.locator("#pa-test .pa-quiz-result")).toContainText("6 de 10");
  await expect(page.locator(".pa-hero .pa-badge")).toHaveText("En curso");
  await answerQuiz(page, foundations.test.questions, { wrong: 3 });
  await expect(page.locator("#pa-test .pa-quiz-result")).toContainText("Aprobado.");
  await expect(page.locator(".pa-hero .pa-badge")).toHaveText("Superado");

  await page.goto("/#/academia/full-stack");
  await expect(page.locator(".pa-next")).toContainText("Has terminado todo lo publicado de esta ruta. Quedan 7 módulos en preparación.");
  await page.goto("/#/academia/full-stack/fs-fundamentos/no-existe");
  await expect(page.locator("#pa-title")).toHaveText("No encontramos esta página de la academia");
});

test("proyecto: requisitos, enlaces validados, rúbrica y entrega que cuenta para el módulo", async ({ page }) => {
  await page.goto("/#/academia/full-stack/fs-fundamentos");
  await page.locator("#academy-view").getByRole("link", { name: recetas.title }).click();
  await expect(page).toHaveURL(new RegExp(`${recetas.id}$`));
  await expect(page.locator("#pa-title")).toHaveText(recetas.title);
  await expect(page.locator(".pa-notice").first()).toContainText("no descarga, ejecuta ni corrige tu código");
  await expect(page.locator("#academy-view").getByRole("link", { name: /Project: Recipes/ })).toHaveAttribute("href", "https://www.theodinproject.com/lessons/foundations-recipes");

  // Entregar sin nada: dice lo que falta y no entrega
  await page.getByRole("button", { name: "Marcar como entregado" }).click();
  await expect(page.locator("#pa-project-state")).toContainText("Aún no se puede entregar");
  await expect(page.locator("#pa-project-state")).toBeFocused();

  // Requisitos: se guardan al momento
  for (const r of recetas.requirements) await page.locator(`[data-pa-check="${r.id}"]`).check();
  // Enlaces: un javascript: y un repositorio que no es de GitHub se rechazan y no se guardan
  await page.getByLabel("Demo publicada").fill("javascript:alert(1)");
  await page.getByLabel("Repositorio en GitHub").focus();
  await expect(page.locator("#pa-demo-error")).toContainText("No se ha guardado");
  await expect(page.getByLabel("Demo publicada")).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Repositorio en GitHub").click();
  await page.getByLabel("Repositorio en GitHub").fill("https://gitlab.com/ana/recetas");
  await page.getByLabel("Demo publicada").focus();
  await expect(page.locator("#pa-repo-error")).toContainText("repositorio de GitHub");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pld:academy")).projects["fs1-p-recetas"].repo)).toBe("");

  // Como una persona: pulsa en el campo (al salir del otro se guarda y la vista se repinta) y escribe
  await page.getByLabel("Demo publicada").fill("https://ana.github.io/recetas/");
  await page.getByLabel("Repositorio en GitHub").click();
  await page.getByLabel("Repositorio en GitHub").fill("https://github.com/ana/recetas");
  await page.getByLabel("Demo publicada").focus();
  await expect(page.locator("#pa-repo-error")).toBeEmpty();
  await expect(page.locator("#pa-demo-error")).toBeEmpty();
  await expect(page.getByLabel("Demo publicada")).not.toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#pa-demo-hint").getByRole("link", { name: /abrir/ })).toHaveAttribute("href", "https://ana.github.io/recetas/");
  // El teclado vuelve a la opción elegida de la rúbrica tras guardarla
  await page.locator(`[data-pa-rubric="${recetas.rubric[0].id}"][value="3"]`).check();
  await expect(page.locator(`#pa-rub-${recetas.rubric[0].id}-3`)).toBeFocused();
  for (const c of recetas.rubric) await page.locator(`[data-pa-rubric="${c.id}"][value="3"]`).check();
  await page.getByRole("button", { name: "Marcar como entregado" }).click();
  await expect(page.locator("#pa-project-state")).toContainText("Entregado el");
  await expect(page.locator(".pa-hero .pa-badge")).toHaveText("Entregado");

  // Vaciar la demo de un proyecto entregado reabre la entrega, sin repintar el formulario
  await page.getByLabel("Demo publicada").fill("");
  await page.getByLabel("Repositorio en GitHub").click();
  await expect(page.locator(".pa-hero .pa-badge")).toHaveText("En curso");
  await expect(page.locator("#pa-project-state")).toContainText("Falta el enlace a la demo");
  await expect(page.getByRole("button", { name: "Marcar como entregado" })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pld:academy")).projects["fs1-p-recetas"].delivered)).toBeNull();
  await page.getByLabel("Demo publicada").fill("https://ana.github.io/recetas/");
  await page.getByRole("button", { name: "Marcar como entregado" }).click();
  await expect(page.locator(".pa-hero .pa-badge")).toHaveText("Entregado");
  // Tras recargar sigue igual, y el módulo lo cuenta
  await page.reload();
  await expect(page.getByLabel("Repositorio en GitHub")).toHaveValue("https://github.com/ana/recetas");
  await expect(page.locator(`[data-pa-rubric="${recetas.rubric[0].id}"][value="3"]`)).toBeChecked();
  await page.goto("/#/academia/full-stack/fs-fundamentos");
  await expect(page.locator(".pa-facts")).toContainText("1 de 5");
  // Reabrir la entrega aunque haya un enlace a medio escribir que no vale (no se guarda)
  await page.goto(PROJECT);
  await page.getByLabel("Demo publicada").fill("no es una url");
  await page.getByRole("button", { name: "Volver a abrir la entrega" }).click();
  await expect(page.locator(".pa-hero .pa-badge")).toHaveText("En curso");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pld:academy")).projects["fs1-p-recetas"].demo)).toBe("https://ana.github.io/recetas/");
});

for (const colorScheme of ["light", "dark"]) {
  test(`academia sin infracciones WCAG y sin desbordar en móvil (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.setViewportSize({ width: 360, height: 780 });
    for (const route of ["/#/academia", "/#/academia/rutas", "/#/academia/full-stack", "/#/academia/full-stack/fs-fundamentos", LESSON, PROJECT]) {
      await page.goto(route);
      await expect(page.locator("#pa-title")).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `desborda en ${route}`).toBeLessThanOrEqual(0);
      const results = await new AxeBuilder({ page }).include("#academy-view").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const summary = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`);
      expect(summary, `${route}\n${summary.join("\n")}`).toEqual([]);
    }
  });
}
