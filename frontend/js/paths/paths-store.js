/* Qué rutas de aprendizaje sigue el alumno: en este navegador (pld:paths) y, con sesión iniciada, en la
   cuenta (/api/course-state/paths), con las mismas protecciones que los demás documentos: no se sube nada
   hasta fusionar la copia de la cuenta (sync-gate.js) y cada subida lleva la versión leída (doc-sync.js).
   Se carga con la web, no con la zona: así la fusión al entrar y la subida antes de cerrar sesión ocurren
   aunque no se abra #/rutas. */

import { request } from "../api.js";
import { state as session, subscribe } from "../store.js";
import { createDocSync } from "../doc-sync.js";
import { createSyncGate } from "../sync-gate.js";
import { createUploader } from "../uploader.js";
import { cleanPaths, mergePaths } from "./paths-data.js";

const KEY = "pld:paths";
const PATH = "/api/course-state/paths";
const LABEL = "las rutas de aprendizaje que sigues";

function load() {
  try {
    return cleanPaths(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return cleanPaths(null);
  }
}

/** Documento de la selección (mutable: lo cambia setFollowing y luego savePaths). */
export const paths = load();

const listeners = new Set();
/** Avisa cuando la copia de la cuenta cambia lo que se ve. */
export const onPathsMerged = (listener) => listeners.add(listener);

function mergeRemote(remote) {
  if (!mergePaths(paths, remote.data)) return;
  store();
  for (const listener of listeners) listener();
}

const doc = createDocSync({ path: PATH, request, data: () => paths, merge: mergeRemote, valid: () => gate.ready });

const gate = createSyncGate({
  name: LABEL,
  active: () => Boolean(session.user),
  load: () => request("GET", PATH),
  merge: (remote) => {
    mergeRemote(remote);
    doc.adopt(remote);
  },
  onSynced: () => uploader.changed({ now: true }),
});

const uploader = createUploader({ name: "paths", label: LABEL, gate, push: () => doc.push() });

function store() {
  try {
    localStorage.setItem(KEY, JSON.stringify(paths));
  } catch {
    // sin almacenamiento: dura hasta recargar
  }
}

export function savePaths() {
  store();
  if (session.user) uploader.changed();
}

/** Sube ya el cambio pendiente (antes de cerrar sesión). Devuelve si la cuenta lo tiene todo. */
export async function flushPathsSync() {
  if (!session.user) return true;
  return uploader.flush();
}

export function initPathsSync() {
  subscribe((change) => {
    if (change.type !== "user") return;
    if (session.user) uploader.sessionStarted();
    else uploader.sessionEnded();
    gate.restart();
  });
}
