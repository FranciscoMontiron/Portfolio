import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const MIGRACIONES = [
  `
  CREATE TABLE ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);
  CREATE TABLE sesiones (huella TEXT PRIMARY KEY, creada INTEGER NOT NULL);

  -- Una fila por persona y por día. "visitante" es una huella que cambia todos los días.
  CREATE TABLE visitas (
    id INTEGER PRIMARY KEY, dia TEXT NOT NULL, visitante TEXT NOT NULL,
    inicio INTEGER NOT NULL, origen TEXT NOT NULL,
    UNIQUE (dia, visitante)
  );
  CREATE TABLE eventos (
    id INTEGER PRIMARY KEY, visita_id INTEGER NOT NULL REFERENCES visitas(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL CHECK (tipo IN ('pagina', 'uso')), detalle TEXT NOT NULL, momento INTEGER NOT NULL,
    UNIQUE (visita_id, tipo, detalle)
  );

  CREATE TABLE consultas (
    id INTEGER PRIMARY KEY, creada INTEGER NOT NULL, nombre TEXT NOT NULL, mail TEXT NOT NULL,
    tema TEXT NOT NULL, mensaje TEXT NOT NULL, etapa TEXT NOT NULL DEFAULT 'Nueva',
    atendida INTEGER, origen TEXT NOT NULL DEFAULT 'Sin dato'
  );
  CREATE INDEX consultas_creada ON consultas(creada);
  CREATE TABLE historial (
    id INTEGER PRIMARY KEY, consulta_id INTEGER NOT NULL REFERENCES consultas(id) ON DELETE CASCADE,
    momento INTEGER NOT NULL, texto TEXT NOT NULL
  );
  CREATE INDEX historial_consulta ON historial(consulta_id);
  CREATE TABLE correos (
    id INTEGER PRIMARY KEY, consulta_id INTEGER NOT NULL REFERENCES consultas(id) ON DELETE CASCADE,
    clase TEXT NOT NULL CHECK (clase IN ('aviso', 'copia')),
    estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'enviado', 'fallo')),
    intentos INTEGER NOT NULL DEFAULT 0, proximo INTEGER NOT NULL, error TEXT,
    UNIQUE (consulta_id, clase)
  );

  CREATE TABLE trabajos (
    clave TEXT PRIMARY KEY, titulo TEXT NOT NULL, texto TEXT NOT NULL,
    visible INTEGER NOT NULL, orden INTEGER NOT NULL
  );
  INSERT INTO trabajos VALUES
    ('sitia', 'SITIA: una clase donde todos responden', 'Es el sistema más grande que hice. El docente pregunta, el grupo contesta desde el celular y los resultados aparecen en el momento. Los materiales y las consultas quedan en el mismo lugar.', 1, 0),
    ('caja', 'Gestión y control de caja, con el rastro de cada peso', 'Muchos sistemas te dicen que la caja no cerró. Este busca por qué, guarda quién corrigió qué y cruza lo vendido con lo que se cobró. Lo hice para una agencia y se adapta a cualquier negocio que cierre caja.', 1, 1),
    ('agencia', 'Tu cliente ve a dónde puede viajar y te escribe', 'Una agencia de pasajes de La Plata muestra sus destinos en un mapa. El pasajero toca un punto, ve el recorrido y los horarios, y consulta por WhatsApp con el destino ya escrito.', 1, 2),
    ('videojuegos', 'Videojuegos', 'Proyectos propios en desarrollo.', 0, 3);
  `,
];

export function abrirBase(carpeta) {
  mkdirSync(carpeta, { recursive: true });
  const db = new Database(join(carpeta, 'sitio.db'));
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  const version = db.pragma('user_version', { simple: true });
  for (let v = version; v < MIGRACIONES.length; v++) {
    db.transaction(() => {
      db.exec(MIGRACIONES[v]);
      db.pragma(`user_version = ${v + 1}`);
    })();
  }
  importarSitioAnterior(db, join(carpeta, 'portfolio.db'));
  return db;
}

export const leerAjuste = (db, clave) => db.prepare('SELECT valor FROM ajustes WHERE clave = ?').pluck().get(clave);
export const guardarAjuste = (db, clave, valor) =>
  db.prepare('INSERT INTO ajustes VALUES (?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor').run(clave, String(valor));

/** Trae una sola vez los mensajes del formulario viejo. La base anterior se abre de solo lectura. */
function importarSitioAnterior(db, archivo) {
  if (leerAjuste(db, 'importado') || !existsSync(archivo)) return;
  const vieja = new Database(archivo, { readonly: true, fileMustExist: true });
  try {
    const hay = vieja.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'contact_messages'").get();
    const mensajes = hay ? vieja.prepare("SELECT *, CAST(strftime('%s', created_at) AS INTEGER) * 1000 AS ms FROM contact_messages ORDER BY id").all() : [];
    db.transaction(() => {
      for (const m of mensajes) {
        const creada = m.ms ?? Date.now();
        const { lastInsertRowid } = db
          .prepare("INSERT INTO consultas (creada, nombre, mail, tema, mensaje, origen) VALUES (?, ?, ?, ?, ?, 'Sitio anterior')")
          .run(creada, m.name, m.email, m.reason || 'Otra cosa', m.message);
        db.prepare('INSERT INTO historial (consulta_id, momento, texto) VALUES (?, ?, ?)').run(lastInsertRowid, creada, 'Envió la consulta desde el sitio anterior.');
      }
      guardarAjuste(db, 'importado', Date.now());
    })();
    console.log(`Se importaron ${mensajes.length} mensajes del sitio anterior.`);
  } finally {
    vieja.close();
  }
}
