import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { guardarAjuste, leerAjuste } from './db.js';
import { dia, hora } from './fechas.js';

const CONSERVAR = 14;

/** Una copia por día a partir de las 3 de la mañana. Guarda las últimas 14. */
export function crearRespaldo(db, carpetaDatos, { reloj = Date.now } = {}) {
  const carpeta = join(carpetaDatos, 'respaldos');
  let enCurso = false;
  return async function respaldarSiToca() {
    const ahora = reloj(), hoy = dia(ahora);
    const ultima = Number(leerAjuste(db, 'ultima_copia') ?? 0);
    const primera = ultima === 0;
    if (enCurso || dia(ultima) === hoy || (!primera && hora(ahora) < '03:00')) return false;
    enCurso = true;
    try {
      mkdirSync(carpeta, { recursive: true });
      const destino = join(carpeta, `sitio-${hoy}.db`);
      await db.backup(`${destino}.tmp`);
      renameSync(`${destino}.tmp`, destino);
      guardarAjuste(db, 'ultima_copia', ahora);
      const copias = readdirSync(carpeta).filter((f) => /^sitio-\d{4}-\d\d-\d\d\.db$/.test(f)).sort();
      for (const vieja of copias.slice(0, -CONSERVAR)) rmSync(join(carpeta, vieja));
      return true;
    } finally {
      enCurso = false;
    }
  };
}
