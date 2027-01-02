/* De quién es el progreso guardado en este navegador (AUTH-02).

   Al cerrar sesión con todo guardado, el progreso se borra del navegador. Pero queda en él cuando la
   sesión caduca o cuando el alumno elige conservar lo que no se pudo subir (SYNC-01). Si después
   entra OTRA cuenta en el mismo equipo (un aula), la fusión inicial subiría a esa cuenta el progreso
   de la primera. Para evitarlo se apunta el dueño (`pld:owner`, el id de la cuenta):

   - Sin dueño (progreso sin cuenta o de antes de este cambio): se fusiona con la cuenta que entra,
     como siempre.
   - Mismo dueño: se fusiona.
   - Otro dueño: no se mezcla ni se borra. Se aparta en `pld:stash:<id>` y, si la cuenta que entra
     tenía algo apartado, se recupera. Cuando la primera cuenta vuelva a entrar, recuperará lo suyo.

   No depende del DOM: el almacenamiento se inyecta para poder probarlo con node --test. */

export const OWNER_KEY = "pld:owner";
export const STASH_PREFIX = "pld:stash:";

// Claves de pld: que no son progreso de nadie
const NOT_PROGRESS = new Set(["pld:prefs", "pld:session", OWNER_KEY, "pld:flash", "pld:lang-suggested"]);

export const isProgressKey = (key) => key.startsWith("pld:") && !NOT_PROGRESS.has(key) && !key.startsWith(STASH_PREFIX);

/** Datos que solo existen en este navegador, sin copia en la cuenta (DEC-012, opción C): son
    progreso (si entra otra cuenta se apartan para su dueño), pero cerrar sesión no los borra,
    porque se perderían. Se borran solo a petición del alumno. */
export const LOCAL_ONLY_KEYS = Object.freeze(["pld:career-finance"]);

/** Lo que cerrar sesión borra del navegador: todo lo personal salvo preferencias, lo apartado de
    otras cuentas (AUTH-02) y lo que solo existe aquí. */
export const clearedOnLogout = (key) =>
  key.startsWith("pld:") && key !== "pld:prefs" && !key.startsWith(STASH_PREFIX) && !LOCAL_ONLY_KEYS.includes(key);

const keysOf = (storage) => {
  const keys = [];
  for (let i = 0; i < storage.length; i += 1) keys.push(storage.key(i));
  return keys;
};

/** Lo apartado en `key`. Si está dañado no se puede recuperar nada: cuenta como vacío. */
function readStash(storage, key) {
  try {
    const saved = JSON.parse(storage.getItem(key) ?? "{}");
    return saved !== null && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

/** Escribe una clave que ocupa lo mismo que lo que se va a quitar: si no cabe con las dos copias a la
    vez, quita primero las claves de `sources` (sus valores ya están dentro de `value`). */
function moveInto(storage, key, value, sources) {
  try {
    storage.setItem(key, value);
    for (const source of sources) storage.removeItem(source);
  } catch {
    for (const source of sources) storage.removeItem(source);
    storage.setItem(key, value);
  }
}

/** Deja las claves pld: como estaban en `before`. */
function rollback(storage, before) {
  for (const key of keysOf(storage)) if (key.startsWith("pld:") && !before.has(key)) storage.removeItem(key);
  // Primero lo que ocupa menos que ahora: libera el espacio que necesita el resto
  const shrinks = ([key, value]) => (storage.getItem(key)?.length ?? 0) - value.length;
  for (const [key, value] of [...before].sort((a, b) => shrinks(b) - shrinks(a))) {
    if (storage.getItem(key) !== value) storage.setItem(key, value);
  }
}

/**
 * Prepara el progreso local para la cuenta `userId` que acaba de entrar. O sale entero o no cambia
 * nada: si algo falla (almacenamiento lleno), deja todo como estaba, dueño incluido, y lanza el
 * error. Quien llama NO debe seguir con la sesión: fusionaría el progreso de otra cuenta con esta.
 * @returns {{swapped: boolean}} swapped = se apartó o recuperó progreso: hay que recargar la página
 *   para que la app lea el progreso que ahora corresponde.
 */
export function claimLocalProgress(userId, storage) {
  const before = new Map(keysOf(storage).filter((key) => key.startsWith("pld:")).map((key) => [key, storage.getItem(key)]));
  try {
    return claim(String(userId), storage);
  } catch (error) {
    rollback(storage, before);
    throw error;
  }
}

function claim(me, storage) {
  const owner = storage.getItem(OWNER_KEY);
  const progress = keysOf(storage).filter(isProgressKey);
  const hasStash = storage.getItem(STASH_PREFIX + me) !== null;
  const foreign = owner !== null && owner !== me && progress.length > 0;
  let swapped = foreign;

  if (foreign) {
    // Lo de la otra cuenta se aparta entero (sumado a lo que ya tuviera apartado) y se quita de aquí
    const previous = readStash(storage, STASH_PREFIX + owner);
    const saved = Object.fromEntries(progress.map((key) => [key, storage.getItem(key)]));
    moveInto(storage, STASH_PREFIX + owner, JSON.stringify({ ...previous, ...saved }), progress);
  }
  if (hasStash) {
    // Se recupera lo apartado de esta cuenta. Si aquí hay progreso sin cuenta en la misma clave, no se
    // pisa: esa parte sigue apartada y se recuperará la próxima vez que no choque.
    const stashed = Object.entries(readStash(storage, STASH_PREFIX + me)).filter(([key]) => isProgressKey(key));
    storage.removeItem(STASH_PREFIX + me); // antes de copiarlo: no hace falta espacio para las dos copias
    const left = {};
    for (const [key, value] of stashed) {
      if (storage.getItem(key) === null) {
        storage.setItem(key, value);
        swapped = true;
      } else left[key] = value;
    }
    if (Object.keys(left).length) storage.setItem(STASH_PREFIX + me, JSON.stringify(left));
  }
  try {
    storage.setItem(OWNER_KEY, me); // al final: el dueño solo cambia si lo demás ha salido bien
  } catch (error) {
    if (foreign) throw error; // sin progreso ajeno no hay nada que mezclar: la sesión puede seguir
  }
  // Solo hace falta recargar si cambió algo (si todo lo apartado choca, no se recarga en bucle)
  return { swapped };
}
