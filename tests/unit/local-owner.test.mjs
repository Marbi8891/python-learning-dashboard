// AUTH-02: el progreso que queda en un navegador compartido no se sube a otra cuenta, ni se borra.
import assert from "node:assert/strict";
import { test } from "node:test";
import { claimLocalProgress, clearedOnLogout, isProgressKey, LOCAL_ONLY_KEYS, OWNER_KEY, STASH_PREFIX } from "../../frontend/js/local-owner.js";
import { FINANCE_KEY } from "../../frontend/js/career/career-finance.js";

/** localStorage en memoria con la misma interfaz. Con `limit`, no caben más caracteres (cuota). */
function memoryStorage(initial = {}, { limit = Infinity, refuse = () => false } = {}) {
  const map = new Map(Object.entries(initial));
  const used = (skip) => [...map].reduce((sum, [k, v]) => sum + (k === skip ? 0 : k.length + v.length), 0);
  return {
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      if (refuse(k) || used(k) + k.length + String(v).length > limit) throw new Error("QuotaExceededError");
      map.set(k, String(v));
    },
    removeItem: (k) => map.delete(k),
    dump: () => Object.fromEntries(map),
  };
}

test("solo cuenta como progreso lo que es de un alumno", () => {
  assert.ok(isProgressKey("pld:pcap"));
  assert.ok(isProgressKey("pld:course:sql"));
  assert.ok(isProgressKey("pld:draft:variables"));
  for (const key of ["pld:prefs", "pld:session", OWNER_KEY, "pld:flash", `${STASH_PREFIX}7`, "otra:cosa"]) {
    assert.equal(isProgressKey(key), false, key);
  }
});

test("progreso sin dueño (sin cuenta o de antes): se queda para fusionarlo con la cuenta que entra", () => {
  const storage = memoryStorage({ "pld:pcap": '{"known":["a"]}' });
  assert.deepEqual(claimLocalProgress(1, storage), { swapped: false });
  assert.equal(storage.getItem("pld:pcap"), '{"known":["a"]}');
  assert.equal(storage.getItem(OWNER_KEY), "1");
});

test("mismo dueño: no se toca nada", () => {
  const storage = memoryStorage({ [OWNER_KEY]: "1", "pld:learn": "{}" });
  assert.deepEqual(claimLocalProgress(1, storage), { swapped: false });
  assert.equal(storage.getItem("pld:learn"), "{}");
});

test("progreso de otra cuenta: se aparta sin mezclarlo ni borrarlo, y vuelve cuando esa cuenta entra", () => {
  const storage = memoryStorage({ [OWNER_KEY]: "1", "pld:pcap": "A", "pld:course:sql": "A-sql", "pld:prefs": "p" });

  // Entra la cuenta 2 en el mismo navegador
  assert.deepEqual(claimLocalProgress(2, storage), { swapped: true });
  assert.equal(storage.getItem("pld:pcap"), null, "la cuenta 2 no ve ni sube lo de la 1");
  assert.equal(storage.getItem("pld:prefs"), "p", "las preferencias de aspecto se quedan");
  assert.deepEqual(JSON.parse(storage.getItem(`${STASH_PREFIX}1`)), { "pld:pcap": "A", "pld:course:sql": "A-sql" });
  assert.equal(storage.getItem(OWNER_KEY), "2");

  // La cuenta 2 hace algo; después vuelve la cuenta 1
  storage.setItem("pld:pcap", "B");
  assert.deepEqual(claimLocalProgress(1, storage), { swapped: true });
  assert.equal(storage.getItem("pld:pcap"), "A");
  assert.equal(storage.getItem("pld:course:sql"), "A-sql");
  assert.equal(storage.getItem(`${STASH_PREFIX}1`), null);
  assert.deepEqual(JSON.parse(storage.getItem(`${STASH_PREFIX}2`)), { "pld:pcap": "B" });
});

test("lo apartado no pisa progreso sin cuenta en la misma clave, y no provoca recargas en bucle", () => {
  const storage = memoryStorage({ [`${STASH_PREFIX}1`]: JSON.stringify({ "pld:pcap": "A", "pld:learn": "A-learn" }), "pld:pcap": "anon" });
  assert.deepEqual(claimLocalProgress(1, storage), { swapped: true });
  assert.equal(storage.getItem("pld:pcap"), "anon");
  assert.equal(storage.getItem("pld:learn"), "A-learn");
  assert.deepEqual(JSON.parse(storage.getItem(`${STASH_PREFIX}1`)), { "pld:pcap": "A" });
  // Al volver a cargar la página con la misma sesión no cambia nada más: no se recarga otra vez
  assert.deepEqual(claimLocalProgress(1, storage), { swapped: false });
});

test("una cuenta sin progreso en el navegador simplemente pasa a ser la dueña", () => {
  const storage = memoryStorage({ [OWNER_KEY]: "1", "pld:prefs": "p" });
  assert.deepEqual(claimLocalProgress(2, storage), { swapped: false });
  assert.equal(storage.getItem(OWNER_KEY), "2");
});

test("cerrar sesión borra lo personal salvo preferencias, lo apartado y lo que solo existe aquí (DEC-012)", () => {
  for (const key of ["pld:pcap", "pld:course:sql", "pld:career", "pld:draft:variables", "pld:owner"]) assert.equal(clearedOnLogout(key), true, key);
  for (const key of ["pld:prefs", `${STASH_PREFIX}7`, FINANCE_KEY, "otra:cosa"]) assert.equal(clearedOnLogout(key), false, key);
  assert.ok(LOCAL_ONLY_KEYS.includes(FINANCE_KEY), "los datos económicos no tienen copia en la cuenta");
});

test("los datos económicos son progreso: si entra otra cuenta se apartan para su dueño y vuelven", () => {
  assert.ok(isProgressKey(FINANCE_KEY));
  const storage = memoryStorage({ [OWNER_KEY]: "1", [FINANCE_KEY]: "dinero-de-1" });
  assert.deepEqual(claimLocalProgress(2, storage), { swapped: true });
  assert.equal(storage.getItem(FINANCE_KEY), null, "la cuenta 2 no los ve");
  assert.deepEqual(claimLocalProgress(1, storage), { swapped: true });
  assert.equal(storage.getItem(FINANCE_KEY), "dinero-de-1");
});

const FULL = { [OWNER_KEY]: "1", "pld:completed": '["hola"]', "pld:pcap": "x".repeat(500), "pld:prefs": "p" };

test("sin espacio para dos copias, aparta igualmente lo de la otra cuenta", () => {
  const storage = memoryStorage(FULL, { limit: 700 });
  assert.deepEqual(claimLocalProgress(2, storage), { swapped: true });
  assert.equal(storage.getItem("pld:pcap"), null);
  assert.equal(JSON.parse(storage.getItem(`${STASH_PREFIX}1`))["pld:pcap"].length, 500);
  assert.equal(storage.getItem(OWNER_KEY), "2");
});

test("si no se puede apartar, avisa y no cambia nada: ni el dueño ni el progreso", () => {
  const storage = memoryStorage(FULL, { refuse: (key) => key.startsWith(STASH_PREFIX) });
  assert.throws(() => claimLocalProgress(2, storage), /QuotaExceededError/);
  assert.deepEqual(storage.dump(), FULL);
  // La dueña puede volver a entrar con todo en su sitio
  assert.deepEqual(claimLocalProgress(1, storage), { swapped: false });
});

test("un apartado dañado no impide apartar lo de ahora ni bloquea a su dueña", () => {
  const storage = memoryStorage({ [OWNER_KEY]: "1", "pld:pcap": "A", [`${STASH_PREFIX}1`]: "{roto" });
  assert.deepEqual(claimLocalProgress(2, storage), { swapped: true });
  assert.deepEqual(JSON.parse(storage.getItem(`${STASH_PREFIX}1`)), { "pld:pcap": "A" });
  const own = memoryStorage({ [OWNER_KEY]: "1", [`${STASH_PREFIX}1`]: "{roto" });
  assert.deepEqual(claimLocalProgress(1, own), { swapped: false });
});

test("con el almacenamiento lleno y sin progreso de otra cuenta, se puede entrar", () => {
  const storage = memoryStorage({ "pld:pcap": "anon" }, { refuse: (key) => key === OWNER_KEY });
  assert.deepEqual(claimLocalProgress(1, storage), { swapped: false });
  assert.equal(storage.getItem("pld:pcap"), "anon");
});
