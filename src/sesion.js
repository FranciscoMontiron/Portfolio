import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { guardarAjuste } from './db.js';

const DURACION = 14 * 86_400_000;
const sha = (texto) => createHash('sha256').update(texto).digest();

export function leerCookies(req) {
  const salida = {};
  for (const par of (req.headers.cookie ?? '').split(';')) {
    const i = par.indexOf('=');
    if (i > 0) salida[par.slice(0, i).trim()] = par.slice(i + 1).trim();
  }
  return salida;
}

/** Tope de intentos por dirección en una ventana de tiempo. Vive en memoria. */
export function crearLimite({ maximo, ventana, reloj = Date.now }) {
  const usos = new Map();
  const vigentes = (k) => (usos.get(k) ?? []).filter((t) => t > reloj() - ventana);
  return {
    lleno: (k) => vigentes(k).length >= maximo,
    sumar(k) {
      if (usos.size > 5000) for (const clave of usos.keys()) if (!vigentes(clave).length) usos.delete(clave);
      usos.set(k, [...vigentes(k), reloj()]);
    },
    limpiar: (k) => usos.delete(k),
  };
}

export function crearSesiones(db, config, { reloj = Date.now } = {}) {
  // La clave forma parte de la huella: al cambiarla se cierran todas las sesiones.
  const huella = (ficha) => sha(`${config.clavePanel}|${ficha}`).toString('hex');
  const opciones = { httpOnly: true, sameSite: 'lax', secure: config.produccion, path: '/' };
  const NOMBRE = config.produccion ? '__Host-sesion' : 'sesion';

  return {
    habilitado: Boolean(config.clavePanel),
    claveCorrecta: (clave) => Boolean(config.clavePanel) && typeof clave === 'string' && timingSafeEqual(sha(clave), sha(config.clavePanel)),
    abrir(res) {
      const ficha = randomBytes(32).toString('base64url');
      db.prepare('DELETE FROM sesiones WHERE creada < ?').run(reloj() - DURACION);
      db.prepare('INSERT INTO sesiones VALUES (?, ?)').run(huella(ficha), reloj());
      guardarAjuste(db, 'ultimo_ingreso', reloj());
      res.cookie(NOMBRE, ficha, { ...opciones, maxAge: DURACION });
      res.cookie('no_contar', '1', { ...opciones, maxAge: 365 * 86_400_000 });
    },
    cerrar(req, res) {
      const ficha = leerCookies(req)[NOMBRE];
      if (ficha) db.prepare('DELETE FROM sesiones WHERE huella = ?').run(huella(ficha));
      res.clearCookie(NOMBRE, opciones);
    },
    activa(req) {
      const ficha = leerCookies(req)[NOMBRE];
      if (!config.clavePanel || !ficha) return false;
      return Boolean(db.prepare('SELECT 1 FROM sesiones WHERE huella = ? AND creada > ?').get(huella(ficha), reloj() - DURACION));
    },
  };
}
