// El README es lo primero que ve quien llega al repositorio: sus cifras tienen que ser las del temario publicado.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const data = (name) => JSON.parse(read(`frontend/data/${name}.json`));

test("las cifras del README coinciden con el temario", () => {
  const readme = read("README.md");
  const { concepts, exercises } = data("learning");
  const lessons = data("lessons").modules.flatMap((m) => m.lessons);
  const { questions } = data("pcap");
  assert.ok(readme.includes(`${concepts.length} conceptos con explicación, ejemplo línea a línea y ${exercises.length} ejercicios`));
  assert.ok(readme.includes(`**Curso del PCAP:** ${lessons.length} lecciones`));
  assert.ok(readme.includes(`${questions.length} preguntas en español o inglés`));
});
