/* Progreso de AI Academy: se guarda en este navegador (pld:ai-academy:v1) y, con sesión iniciada,
   en la cuenta (/api/course-state/aiacademy), con las mismas protecciones que el curso de
   ciberseguridad: no se sube nada hasta fusionar la copia de la cuenta (sync-gate.js) y cada subida
   lleva la versión leída (doc-sync.js). Se carga con la web, no con la zona: así la fusión al entrar
   y la subida antes de cerrar sesión ocurren aunque no se abra el curso. */

import { request } from "./api.js";
import { state as session, subscribe } from "./store.js";
import { createDocSync } from "./doc-sync.js";
import { createSyncGate } from "./sync-gate.js";
import { createUploader } from "./uploader.js";
import { cleanAIAcademy, mergeAIAcademy } from "./ai-academy-data.js";

const KEY = "pld:ai-academy:v1";
const COURSE = "aiacademy";
const LABEL = "el curso AI Academy";

function load() {
  try {
    return cleanAIAcademy(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return cleanAIAcademy(null);
  }
}

/** Documento del curso (mutable: lo cambian las funciones de ai-academy-data.js y luego saveAIAcademy). */
export const aiAcademy = load();

const listeners = new Set();
/** Avisa cuando la copia de la cuenta cambia lo que se ve. */
export const onAIAcademyMerged = (listener) => listeners.add(listener);

function mergeRemote(remote) {
  if (!mergeAIAcademy(aiAcademy, remote.data)) return;
  store();
  for (const listener of listeners) listener();
}

const doc = createDocSync({
  path: `/api/course-state/${COURSE}`,
  request,
  data: () => aiAcademy,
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

function store() {
  try {
    localStorage.setItem(KEY, JSON.stringify(aiAcademy));
  } catch {
    // sin almacenamiento: dura hasta recargar
  }
}

export function saveAIAcademy() {
  store();
  if (session.user) uploader.changed();
}

/** Sube ya el cambio pendiente (antes de cerrar sesión). Devuelve si la cuenta lo tiene todo. */
export async function flushAIAcademySync() {
  if (!session.user) return true;
  return uploader.flush();
}

export function initAIAcademySync() {
  subscribe((change) => {
    if (change.type !== "user") return;
    if (session.user) uploader.sessionStarted();
    else uploader.sessionEnded();
    gate.restart();
  });
}
