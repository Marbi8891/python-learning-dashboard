/* Progreso de la Academia de programación (DEC-022): se guarda en este navegador (pld:academy) y, con
   sesión iniciada, en la cuenta (/api/course-state/academy), con las mismas protecciones que el resto de
   documentos: no se sube nada hasta haber fusionado la copia de la cuenta (sync-gate.js) y cada subida
   lleva la versión leída (doc-sync.js). Se carga con la web, no con la zona: así la fusión al entrar y la
   subida antes de cerrar sesión ocurren aunque no se abra la academia. La lógica está en academy-data.js. */

import { request } from "../api.js";
import { state as session, subscribe } from "../store.js";
import { createDocSync } from "../doc-sync.js";
import { createSyncGate } from "../sync-gate.js";
import { createUploader } from "../uploader.js";
import { cleanAcademy, mergeAcademy } from "./academy-data.js";

const KEY = "pld:academy";
const COURSE = "academy";
const LABEL = "la Academia de programación";

function load() {
  try {
    return cleanAcademy(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return cleanAcademy(null);
  }
}

/** Documento de la academia (mutable: las funciones de academy-data.js lo modifican y luego se llama a saveAcademy). */
export const academy = load();

const listeners = new Set();
/** Avisa cuando la copia de la cuenta cambia lo que se ve (no en los cambios hechos en esta pestaña). */
export const onAcademyMerged = (listener) => listeners.add(listener);

function mergeRemote(remote) {
  if (!mergeAcademy(academy, remote.data)) return;
  store();
  for (const listener of listeners) listener();
}

const doc = createDocSync({
  path: `/api/course-state/${COURSE}`,
  request,
  data: () => academy,
  merge: mergeRemote,
  valid: () => gate.ready,
});

const gate = createSyncGate({
  name: LABEL,
  active: () => Boolean(session.user),
  load: () => request("GET", `/api/course-state/${COURSE}`),
  merge: (remote) => {
    mergeRemote(remote);
    doc.adopt(remote);
  },
  onSynced: () => uploader.changed({ now: true }),
});

const uploader = createUploader({ name: COURSE, label: LABEL, gate, push: () => doc.push() });

/** Guarda en el navegador. false si no se pudo (almacenamiento lleno o bloqueado). */
function store() {
  try {
    localStorage.setItem(KEY, JSON.stringify(academy));
    return true;
  } catch {
    return false; // sin almacenamiento: dura hasta recargar
  }
}

/** Guarda el cambio. Devuelve "local" (en este navegador), "account" (además se subirá a la cuenta)
    o "memory" (no se pudo guardar en el navegador ni hay sesión: se pierde al recargar). */
export function saveAcademy() {
  const saved = store();
  if (session.user) {
    uploader.changed();
    return "account";
  }
  return saved ? "local" : "memory";
}

/** Sube ya el cambio pendiente (antes de cerrar sesión). Devuelve si la cuenta lo tiene todo. */
export async function flushAcademySync() {
  if (!session.user) return true;
  return uploader.flush();
}

export function initAcademySync() {
  subscribe((change) => {
    if (change.type !== "user") return;
    if (session.user) uploader.sessionStarted();
    else uploader.sessionEnded();
    gate.restart();
  });
}
