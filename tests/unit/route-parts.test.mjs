// Una ruta mal codificada no puede romper la navegación.
import assert from "node:assert/strict";
import { test } from "node:test";
import { decodePart } from "../../frontend/js/route-parts.js";

test("decodifica lo que está bien escrito", () => {
  assert.equal(decodePart("bucles"), "bucles");
  assert.equal(decodePart("a%C3%B1o%20nuevo"), "año nuevo");
  assert.equal(decodePart(""), "");
});

test("lo mal codificado se queda tal cual, sin lanzar errores", () => {
  for (const text of ["%E0", "%", "100%", "%zz"]) assert.equal(decodePart(text), text);
});

test("sirve para map: ignora el índice", () => {
  assert.deepEqual("#/daw/%E0/x".split("/").map(decodePart), ["#", "daw", "%E0", "x"]);
});
