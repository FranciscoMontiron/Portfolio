import { createHash, randomBytes } from 'node:crypto';
import { guardarAjuste, leerAjuste } from './db.js';
import { dia, diasEntre, sumarDias } from './fechas.js';

const ROBOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|uptime|curl|wget|python|axios|node-fetch|go-http|java\/|facebookexternalhit|whatsapp|scan/i;
const PAGINAS = new Set(['/', '/sitia', '/agencia', '/contacto']);
const USOS = { sitia: 'Votó en la demostración de SITIA.', caja: 'Usó el control de caja.', mapa: 'Recorrió el mapa de destinos.' };
const CONOCIDOS = [
  [/(^|\.)linkedin\.com$|^lnkd\.in$|^com\.linkedin/, 'LinkedIn'],
  [/(^|\.)google\.[a-z.]+$/, 'Google'],
  [/(^|\.)bing\.com$/, 'Bing'],
  [/(^|\.)github\.com$/, 'GitHub'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)facebook\.com$/, 'Facebook'],
  [/^(t\.co|x\.com|twitter\.com)$/, 'X'],
  [/(^|\.)whatsapp\.com$|^wa\.me$/, 'WhatsApp'],
];

/** Convierte la dirección de la que viene alguien en un nombre legible. */
export function nombreOrigen(referente, etiqueta, hostPropio) {
  if (typeof etiqueta === 'string' && /^[\p{L}\p{N} ._-]{2,40}$/u.test(etiqueta)) {
    const conocido = CONOCIDOS.find(([, nombre]) => nombre.toLowerCase() === etiqueta.toLowerCase());
    return conocido ? conocido[1] : etiqueta;
  }
  let host;
  try { host = new URL(referente).hostname.toLowerCase().replace(/^www\./, ''); } catch { return 'Link directo'; }
  if (!host || host === hostPropio.replace(/^www\./, '')) return 'Link directo';
  return CONOCIDOS.find(([patron]) => patron.test(host))?.[1] ?? host.slice(0, 80);
}

export function crearVisitas(db, { hostPropio, reloj = Date.now }) {
  // La sal cambia cada día y la anterior se pisa: no se puede reconocer a nadie de un día para otro.
  function sal(hoy) {
    const [fecha, valor] = (leerAjuste(db, 'sal') ?? '').split(':');
    if (fecha === hoy) return valor;
    const nueva = randomBytes(32).toString('hex');
    guardarAjuste(db, 'sal', `${hoy}:${nueva}`);
    return nueva;
  }
  const huella = (hoy, ip, agente) => createHash('sha256').update(`${sal(hoy)}|${ip}|${agente}`).digest('hex').slice(0, 24);
  const buscar = db.prepare('SELECT * FROM visitas WHERE dia = ? AND visitante = ?');
  const agregar = db.prepare('INSERT INTO visitas (dia, visitante, inicio, origen) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING');
  const evento = db.prepare('INSERT INTO eventos (visita_id, tipo, detalle, momento) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING');

  return {
    registrar({ ip, agente = '', pagina, uso, referente, etiqueta }) {
      if (!agente || ROBOTS.test(agente)) return false;
      const esPagina = PAGINAS.has(pagina);
      const esUso = typeof uso === 'string' && Object.hasOwn(USOS, uso);
      if (!esPagina && !esUso) return false;
      const ahora = reloj(), hoy = dia(ahora), quien = huella(hoy, ip, agente);
      db.transaction(() => {
        agregar.run(hoy, quien, ahora, nombreOrigen(referente, etiqueta, hostPropio));
        const { id } = buscar.get(hoy, quien);
        evento.run(id, esUso ? 'uso' : 'pagina', esUso ? uso : pagina, ahora);
      })();
      return true;
    },

    /** Lo que hizo hoy esta persona, para el historial de su consulta. */
    recorrido({ ip, agente = '' }) {
      const hoy = dia(reloj());
      const visita = buscar.get(hoy, huella(hoy, ip, agente));
      if (!visita) return null;
      const casos = { '/sitia': 'Leyó la página de SITIA.', '/agencia': 'Leyó el caso de la agencia.' };
      const pasos = db.prepare('SELECT * FROM eventos WHERE visita_id = ? ORDER BY momento').all(visita.id)
        .map((e) => ({ momento: e.momento, texto: e.tipo === 'uso' ? USOS[e.detalle] : casos[e.detalle] }))
        .filter((p) => p.texto);
      const entrada = visita.origen === 'Link directo' ? 'Entró con un link directo.' : `Entró desde ${visita.origen}.`;
      return { origen: visita.origen, pasos: [{ momento: visita.inicio, texto: entrada }, ...pasos] };
    },

    resumen(dias) {
      const hoy = dia(reloj());
      const desde = sumarDias(hoy, 1 - dias);
      const cuenta = (a, b) => db.prepare('SELECT COUNT(*) FROM visitas WHERE dia BETWEEN ? AND ?').pluck().get(a, b);
      const conEvento = (cond) => db.prepare(`SELECT COUNT(DISTINCT v.id) FROM visitas v JOIN eventos e ON e.visita_id = v.id WHERE v.dia >= ? AND ${cond}`).pluck().get(desde);
      const porDia = Object.fromEntries(db.prepare('SELECT dia, COUNT(*) FROM visitas WHERE dia >= ? GROUP BY dia').raw().all(desde));
      const tramo = dias > 31 ? 7 : 1;
      const serie = Array(Math.ceil(dias / tramo)).fill(0);
      for (const [d, n] of Object.entries(porDia)) serie[serie.length - 1 - Math.floor(diasEntre(d, hoy) / tramo)] += n;
      return {
        hoy, desde, serie, semanal: tramo === 7,
        total: cuenta(desde, hoy),
        antes: cuenta(sumarDias(desde, -dias), sumarDias(desde, -1)),
        usaron: conEvento("e.tipo = 'uso'"),
        leyeron: conEvento("e.tipo = 'pagina' AND e.detalle IN ('/sitia', '/agencia')"),
        origenes: db.prepare('SELECT origen, COUNT(*) AS visitas FROM visitas WHERE dia >= ? GROUP BY origen ORDER BY visitas DESC').all(desde),
      };
    },
  };
}
