// La dirección pública se escribe en varios archivos: si uno se queda atrás, se rompen los enlaces de
// recuperación, el inicio de sesión (CORS) o lo que indexan los buscadores.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const SITE = "https://pythonlearningdashboard.com";
const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const envValue = (key) => new RegExp(`- key: ${key}\\n(?:\\s*#.*\\n)*\\s*value: (.+)`).exec(read("render.yaml"))[1];

test("canonical, Open Graph, sitemap y robots usan el dominio principal", () => {
  const html = read("frontend/index.html");
  assert.match(html, new RegExp(`<link rel="canonical" href="${SITE}/">`));
  assert.match(html, new RegExp(`property="og:url" content="${SITE}/"`));
  assert.match(html, new RegExp(`property="og:image" content="${SITE}/icons/og-image.png"`));
  const urls = [...read("frontend/sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(urls.length >= 3 && urls.every((url) => url.startsWith(`${SITE}/`)), urls.join(" "));
  assert.match(read("frontend/robots.txt"), new RegExp(`^Sitemap: ${SITE}/sitemap.xml$`, "m"));
});

test("la API de producción acepta el dominio y manda allí los enlaces de recuperación", () => {
  assert.equal(envValue("FRONTEND_URL"), SITE);
  const origins = JSON.parse(envValue("CORS_ORIGINS").replace(/^'|'$/g, ""));
  assert.ok(origins.includes(SITE));
  for (const origin of origins) {
    assert.equal(new URL(origin).origin, origin, `${origin}: un origen no lleva ruta ni barra final`);
    assert.ok(origin.startsWith("https://"), origin);
  }
});

test("ninguna página depende de la carpeta /python-learning-dashboard/ de GitHub Pages", () => {
  for (const file of ["index.html", "404.html", "aviso-legal.html", "privacidad.html", "manifest.webmanifest", "sw.js"]) {
    assert.doesNotMatch(read(`frontend/${file}`), /["'(]\/python-learning-dashboard\//, file);
  }
});
