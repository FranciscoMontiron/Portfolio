import { dia, sumarDias } from './fechas.js';

export const TEMAS = ['Un sistema a medida', 'Mejorar uno que ya uso', 'Un sitio web', 'Otra cosa'];
export const ETAPAS = ['Nueva', 'En conversación', 'Presupuestada', 'Ganada'];
const limpio = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function validarConsulta(cuerpo = {}) {
  const datos = {
    tema: TEMAS.includes(cuerpo.tema) ? cuerpo.tema : TEMAS[0],
    nombre: limpio(cuerpo.nombre, 120).replace(/\s+/g, ' '),
    mail: limpio(cuerpo.mail, 200),
    mensaje: limpio(cuerpo.mensaje, 5000).replace(/\r\n/g, '\n'),
  };
  let campo = null, falta = null;
  if (!datos.nombre) [campo, falta] = ['nombre', 'Falta tu nombre.'];
  else if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(datos.mail)) [campo, falta] = ['mail', 'Revisá el mail: lo necesito para responderte.'];
  else if (!datos.mensaje) [campo, falta] = ['mensaje', 'Falta el mensaje.'];
  return { datos, campo, falta };
}

export function crearConsultas(db, { reloj = Date.now } = {}) {
  const anotar = (id, texto, momento = reloj()) =>
    db.prepare('INSERT INTO historial (consulta_id, momento, texto) VALUES (?, ?, ?)').run(id, momento, texto);
  const existe = (id) => db.prepare('SELECT * FROM consultas WHERE id = ?').get(id);

  return {
    anotar,

    /** Guarda la consulta y deja los correos en la cola, todo o nada. */
    guardar: db.transaction((datos, recorrido, conCopia) => {
      const ahora = reloj();
      // Un doble clic o una recarga no crea otra consulta.
      const repetida = db.prepare('SELECT id FROM consultas WHERE mail = ? AND mensaje = ? AND creada > ?').pluck().get(datos.mail, datos.mensaje, ahora - 600_000);
      if (repetida) return { id: repetida, repetida: true };
      const { lastInsertRowid } = db.prepare('INSERT INTO consultas (creada, nombre, mail, tema, mensaje, origen) VALUES (?, ?, ?, ?, ?, ?)')
        .run(ahora, datos.nombre, datos.mail, datos.tema, datos.mensaje, recorrido?.origen ?? 'Sin dato');
      const id = Number(lastInsertRowid);
      for (const paso of recorrido?.pasos ?? []) anotar(id, paso.texto, paso.momento);
      anotar(id, 'Envió la consulta.', ahora);
      const encolar = db.prepare('INSERT INTO correos (consulta_id, clase, proximo) VALUES (?, ?, ?)');
      encolar.run(id, 'aviso', ahora);
      if (conCopia) encolar.run(id, 'copia', ahora);
      return { id, repetida: false };
    }),

    listar(etapa) {
      const filtro = ETAPAS.includes(etapa) ? 'WHERE etapa = ?' : '';
      return db.prepare(`SELECT * FROM consultas ${filtro} ORDER BY creada DESC, id DESC`).all(...(filtro ? [etapa] : []));
    },
    cantidades: () => Object.fromEntries(db.prepare('SELECT etapa, COUNT(*) FROM consultas GROUP BY etapa').raw().all()),

    ver(id) {
      const consulta = existe(id);
      if (!consulta) return null;
      return {
        ...consulta,
        historial: db.prepare('SELECT * FROM historial WHERE consulta_id = ? ORDER BY momento DESC, id DESC').all(id),
        aviso: db.prepare("SELECT * FROM correos WHERE consulta_id = ? AND clase = 'aviso'").get(id),
      };
    },

    cambiarEtapa: db.transaction((id, etapa) => {
      const consulta = existe(id);
      if (!consulta || !ETAPAS.includes(etapa) || consulta.etapa === etapa) return false;
      const atendida = consulta.atendida ?? (etapa === 'Nueva' ? null : reloj());
      db.prepare('UPDATE consultas SET etapa = ?, atendida = ? WHERE id = ?').run(etapa, atendida, id);
      anotar(id, `Pasó a ${etapa}.`);
      return true;
    }),
    agregarNota(id, nota) {
      const texto = limpio(nota, 2000);
      if (!texto || !existe(id)) return false;
      anotar(id, `Nota: ${texto}`);
      return true;
    },
    borrar: (id) => db.prepare('DELETE FROM consultas WHERE id = ?').run(id).changes > 0,

    resumen(dias) {
      const ahora = reloj();
      // Medianoche en Argentina, que no cambia la hora: siempre UTC-3.
      const inicio = (fecha) => Date.parse(`${fecha}T00:00:00-03:00`);
      const desde = sumarDias(dia(ahora), 1 - dias);
      const a = inicio(desde), previo = inicio(sumarDias(desde, -dias));
      const contar = (x, y) => db.prepare('SELECT COUNT(*) FROM consultas WHERE creada >= ? AND creada < ?').pluck().get(x, y);
      const mediana = (x, y) => {
        const l = db.prepare('SELECT atendida - creada FROM consultas WHERE atendida IS NOT NULL AND creada >= ? AND creada < ? ORDER BY 1').pluck().all(x, y);
        return l.length ? (l[(l.length - 1) >> 1] + l[l.length >> 1]) / 2 : null;
      };
      return {
        total: contar(a, ahora + 1), antes: contar(previo, a),
        respuesta: mediana(a, ahora + 1), respuestaAntes: mediana(previo, a),
        porOrigen: Object.fromEntries(db.prepare('SELECT origen, COUNT(*) FROM consultas WHERE creada >= ? GROUP BY origen').raw().all(a)),
        nuevas: db.prepare("SELECT COUNT(*) FROM consultas WHERE etapa = 'Nueva'").pluck().get(),
      };
    },
  };
}
