/* Trozos de la ruta (#/daw/sql/leccion/…) sin codificar. Un enlace cortado o mal copiado («%E0», «%»)
   hace que decodeURIComponent lance un error y la página se quede en blanco: aquí el trozo se deja tal
   cual, así no coincide con nada y cada zona muestra su «no encontramos…». */

export function decodePart(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}
