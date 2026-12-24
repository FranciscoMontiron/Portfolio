export function crearTrabajos(db) {
  const listar = () => db.prepare('SELECT * FROM trabajos ORDER BY orden').all().map((t) => ({ ...t, visible: Boolean(t.visible) }));
  return {
    listar,
    /** Reemplaza títulos, textos, visibilidad y orden. Tiene que venir la lista completa. */
    publicar(lista) {
      const claves = listar().map((t) => t.clave).sort().join();
      const valida = Array.isArray(lista) && lista.every((t) => t && typeof t.titulo === 'string' && t.titulo.trim() && typeof t.texto === 'string' && typeof t.visible === 'boolean')
        && lista.map((t) => t.clave).sort().join() === claves;
      if (!valida) return false;
      const guardar = db.prepare('UPDATE trabajos SET titulo = ?, texto = ?, visible = ?, orden = ? WHERE clave = ?');
      db.transaction(() => lista.forEach((t, i) => guardar.run(t.titulo.trim().slice(0, 160), t.texto.trim().slice(0, 1000), t.visible ? 1 : 0, i, t.clave)))();
      return true;
    },
  };
}
