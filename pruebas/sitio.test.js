import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, beforeEach, afterEach, describe, test } from 'node:test';
import Database from 'better-sqlite3';
import { crearApp } from '../src/app.js';
import { abrirBase, leerAjuste } from '../src/db.js';
import { crearRespaldo } from '../src/respaldo.js';
import { nombreOrigen } from '../src/visitas.js';

const CLAVE = 'una-clave-bien-larga';
const NAVEGADOR = 'Mozilla/5.0 (Windows NT 10.0) Chrome/140 Safari/537.36';
const carpetas = [];
const carpetaNueva = () => { const c = mkdtempSync(join(tmpdir(), 'portfolio-')); carpetas.push(c); return c; };
after(() => carpetas.forEach((c) => rmSync(c, { recursive: true, force: true })));

let s;
async function levantar({ transporte = null, clavePanel = CLAVE } = {}) {
  const reloj = { ahora: Date.parse('2026-12-24T15:00:00-03:00') };
  const db = abrirBase(carpetaNueva());
  const enviados = [];
  const falso = transporte === null ? undefined : { sendMail: async (m) => { if (transporte.falla) throw new Error('sin conexión'); enviados.push(m); } };
  const config = { produccion: false, urlSitio: 'http://sitio.test', clavePanel, correo: { host: '', de: 'yo@example.com', para: 'yo@example.com' } };
  const { app, correo } = crearApp({ db, config, reloj: () => reloj.ahora, transporte: falso });
  const servidor = await new Promise((r) => { const x = app.listen(0, '127.0.0.1', () => r(x)); });
  const base = `http://127.0.0.1:${servidor.address().port}`;
  const pedir = (ruta, { cookie, form, json, origen = base, agente = NAVEGADOR } = {}) => fetch(base + ruta, {
    method: form || json ? 'POST' : 'GET', redirect: 'manual',
    headers: { 'User-Agent': agente, ...(origen && (form || json) ? { Origin: origen } : {}), ...(cookie ? { Cookie: cookie } : {}), ...(json ? { 'Content-Type': 'application/json' } : {}) },
    body: form ? new URLSearchParams(form) : json ? JSON.stringify(json) : undefined,
  });
  const entrar = async () => (await pedir('/panel/entrar', { form: { clave: CLAVE } })).headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  return { db, correo, enviados, reloj, pedir, entrar, cerrar: () => { servidor.close(); servidor.closeAllConnections(); db.close(); } };
}
const CONSULTA = { tema: 'Un sitio web', nombre: 'Ana', mail: 'ana@example.com', mensaje: 'Hola, necesito un sitio.' };
const contar = (tabla) => s.db.prepare(`SELECT COUNT(*) FROM ${tabla}`).pluck().get();

beforeEach(async () => { s = await levantar(); });
afterEach(() => s.cerrar());

describe('sitio público', () => {
  test('las páginas responden y SITIA va primero', async () => {
    for (const ruta of ['/', '/sitia', '/agencia', '/contacto', '/robots.txt', '/sitemap.xml', '/salud']) assert.equal((await s.pedir(ruta)).status, 200, ruta);
    const texto = await (await s.pedir('/')).text();
    assert.ok(texto.indexOf('t-sitia') < texto.indexOf('t-caja') && texto.indexOf('t-caja') < texto.indexOf('t-agencia'));
    assert.ok(!texto.includes('Videojuegos'));
    assert.ok(!/undefined|\[object|NaN/.test(texto));
  });
  test('una ruta que no existe da 404', async () => assert.equal((await s.pedir('/nada')).status, 404));
});

describe('formulario', () => {
  test('guarda la consulta aunque el correo no esté configurado y no promete una copia', async () => {
    const r = await s.pedir('/contacto', { form: CONSULTA });
    const texto = await r.text();
    assert.equal(r.status, 200);
    assert.match(texto, /Recibí tu mensaje, Ana/);
    assert.doesNotMatch(texto, /copia/);
    assert.equal(contar('consultas'), 1);
    assert.deepEqual(s.db.prepare('SELECT clase, estado FROM correos').all(), [{ clase: 'aviso', estado: 'pendiente' }]);
  });
  test('avisa qué falta y conserva lo escrito', async () => {
    const r = await s.pedir('/contacto', { form: { ...CONSULTA, mail: 'ana' } });
    const texto = await r.text();
    assert.equal(r.status, 422);
    assert.match(texto, /Revisá el mail/);
    assert.match(texto, /Hola, necesito un sitio\./);
    assert.equal(contar('consultas'), 0);
  });
  test('no ejecuta HTML escrito por quien consulta', async () => {
    const malo = '<script>alert(1)</script>';
    assert.ok(!(await (await s.pedir('/contacto', { form: { ...CONSULTA, nombre: malo, mensaje: malo } })).text()).includes(malo));
    assert.ok(!(await (await s.pedir('/panel/consultas', { cookie: await s.entrar() })).text()).includes(malo));
  });
  test('un doble envío no duplica, el robot no entra y hay un tope por hora', async () => {
    await s.pedir('/contacto', { form: CONSULTA });
    await s.pedir('/contacto', { form: CONSULTA });
    await s.pedir('/contacto', { form: { ...CONSULTA, mensaje: 'spam', empresa: 'x' } });
    assert.equal(contar('consultas'), 1);
    for (let i = 0; i < 4; i++) await s.pedir('/contacto', { form: { ...CONSULTA, mensaje: `otro ${i}` } });
    assert.equal((await s.pedir('/contacto', { form: { ...CONSULTA, mensaje: 'uno más' } })).status, 429);
    assert.equal(contar('consultas'), 5);
  });
  test('rechaza envíos desde otro sitio', async () => {
    assert.equal((await s.pedir('/contacto', { form: CONSULTA, origen: 'https://otro.example' })).status, 403);
    assert.equal((await s.pedir('/contacto', { form: CONSULTA, origen: null })).status, 403);
  });
});

describe('correo', () => {
  test('manda aviso y copia, y lo anota', async () => {
    s.cerrar(); s = await levantar({ transporte: {} });
    assert.match(await (await s.pedir('/contacto', { form: CONSULTA })).text(), /Te mando una copia/);
    await s.correo.procesar();
    assert.equal(s.enviados.length, 2);
    assert.equal(s.enviados[0].replyTo.address, 'ana@example.com');
    assert.equal(s.enviados[1].to.address, 'ana@example.com');
    assert.equal(s.correo.sinEntregar(), 0);
  });
  test('si falla, reintenta solo, se rinde al sexto intento y se puede reintentar a mano', async () => {
    s.cerrar(); const transporte = { falla: true }; s = await levantar({ transporte });
    await s.pedir('/contacto', { form: CONSULTA });
    await s.correo.procesar();
    const aviso = () => s.db.prepare("SELECT estado, intentos FROM correos WHERE clase = 'aviso'").get();
    assert.deepEqual(aviso(), { estado: 'pendiente', intentos: 1 });
    await s.correo.procesar();
    assert.equal(aviso().intentos, 1, 'no insiste antes de tiempo');
    for (let i = 0; i < 6; i++) { s.reloj.ahora += 13 * 3_600_000; await s.correo.procesar(); }
    assert.deepEqual(aviso(), { estado: 'fallo', intentos: 6 });
    transporte.falla = false;
    const cookie = await s.entrar();
    assert.match(await (await s.pedir('/panel/consultas/1', { cookie })).text(), /El aviso a tu correo no salió/);
    await s.pedir('/panel/consultas/1/reintentar', { cookie, form: { x: 1 } });
    assert.equal(aviso().estado, 'enviado');
  });
});

describe('visitas', () => {
  const visitar = (json, extra) => s.pedir('/api/visita', { json, ...extra });
  test('cuenta una vez por persona y por día, sin guardar la IP', async () => {
    await visitar({ pagina: '/', referente: 'https://www.linkedin.com/feed' });
    await visitar({ pagina: '/sitia' });
    await visitar({ uso: 'caja' });
    assert.equal(contar('visitas'), 1);
    assert.equal(s.db.prepare('SELECT origen FROM visitas').pluck().get(), 'LinkedIn');
    assert.ok(!JSON.stringify(s.db.prepare('SELECT * FROM visitas').all()).includes('127.0.0.1'));
    const antes = s.db.prepare('SELECT visitante FROM visitas').pluck().get();
    s.reloj.ahora += 86_400_000;
    await visitar({ pagina: '/' });
    assert.equal(contar('visitas'), 2);
    assert.notEqual(s.db.prepare('SELECT visitante FROM visitas ORDER BY id DESC').pluck().get(), antes);
  });
  test('no cuenta robots, páginas inventadas ni al dueño', async () => {
    await visitar({ pagina: '/' }, { agente: 'Googlebot/2.1' });
    await visitar({ pagina: '/inventada' });
    await visitar({ uso: 'toString' });
    await visitar({ pagina: '/' }, { cookie: await s.entrar() });
    assert.equal(contar('visitas'), 0);
  });
  test('la consulta guarda de dónde vino y qué usó', async () => {
    await visitar({ pagina: '/', referente: 'https://www.google.com/' });
    await visitar({ uso: 'mapa' });
    await s.pedir('/contacto', { form: CONSULTA });
    const pagina = await (await s.pedir('/panel/consultas/1', { cookie: await s.entrar() })).text();
    assert.match(pagina, /Entró desde Google\./);
    assert.match(pagina, /Recorrió el mapa/);
  });
  test('reconoce los orígenes', () => {
    const n = (r, e) => nombreOrigen(r, e, 'franciscomontiron.cloud');
    assert.equal(n('https://www.google.com.ar/'), 'Google');
    assert.equal(n('https://lnkd.in/x'), 'LinkedIn');
    assert.equal(n('https://infoagencialp.com/x'), 'infoagencialp.com');
    assert.equal(n('https://notgoogle.example/'), 'notgoogle.example');
    assert.equal(n('https://www.franciscomontiron.cloud/'), 'Link directo');
    assert.equal(n(''), 'Link directo');
    assert.equal(n('', 'linkedin'), 'LinkedIn');
  });
});

describe('panel', () => {
  test('todo pide sesión, también las acciones', async () => {
    await s.pedir('/contacto', { form: CONSULTA });
    for (const ruta of ['/panel', '/panel/consultas', '/panel/consultas/1', '/panel/trabajos']) {
      const r = await s.pedir(ruta);
      assert.equal(r.status, 303, ruta);
      assert.equal(r.headers.get('location'), '/panel/entrar');
    }
    await s.pedir('/panel/consultas/1/borrar', { form: { x: 1 } });
    await s.pedir('/panel/trabajos', { json: { trabajos: [] } });
    assert.equal(contar('consultas'), 1);
  });
  test('frena a quien prueba claves', async () => {
    for (let i = 0; i < 8; i++) assert.equal((await s.pedir('/panel/entrar', { form: { clave: 'mala' } })).status, 401);
    assert.equal((await s.pedir('/panel/entrar', { form: { clave: CLAVE } })).status, 429);
  });
  test('sin clave definida queda cerrado', async () => {
    s.cerrar(); s = await levantar({ clavePanel: null });
    assert.equal((await s.pedir('/panel/entrar', { form: { clave: '' } })).status, 401);
    assert.match(await (await s.pedir('/panel/entrar')).text(), /panel está cerrado/);
  });
  test('salir invalida la sesión y vence a los 14 días', async () => {
    const cookie = await s.entrar();
    assert.equal((await s.pedir('/panel', { cookie })).status, 200);
    await s.pedir('/panel/salir', { cookie, form: { x: 1 } });
    assert.equal((await s.pedir('/panel', { cookie })).status, 303);
    const otra = await s.entrar();
    s.reloj.ahora += 15 * 86_400_000;
    assert.equal((await s.pedir('/panel', { cookie: otra })).status, 303);
  });
  test('sigue una consulta: etapa, nota y borrado', async () => {
    await s.pedir('/contacto', { form: CONSULTA });
    const cookie = await s.entrar();
    s.reloj.ahora += 2 * 3_600_000;
    await s.pedir('/panel/consultas/1/etapa', { cookie, form: { etapa: 'Presupuestada' } });
    await s.pedir('/panel/consultas/1/etapa', { cookie, form: { etapa: 'Inventada' } });
    await s.pedir('/panel/consultas/1/nota', { cookie, form: { nota: 'Llamar el lunes' } });
    const pagina = await (await s.pedir('/panel/consultas/1', { cookie })).text();
    assert.match(pagina, /Pasó a Presupuestada/);
    assert.match(pagina, /Nota: Llamar el lunes/);
    assert.match(await (await s.pedir('/panel', { cookie })).text(), /2 h/);
    await s.pedir('/panel/consultas/1/borrar', { cookie, form: { x: 1 } });
    assert.equal(contar('consultas') + contar('historial') + contar('correos'), 0);
    assert.equal((await s.pedir('/panel/consultas/1', { cookie })).status, 404);
  });
  test('el resumen compara períodos sin mezclar días', async () => {
    const poner = (dia, n) => { for (let i = 0; i < n; i++) s.db.prepare("INSERT INTO visitas (dia, visitante, inicio, origen) VALUES (?, ?, 0, 'Google')").run(dia, `${dia}-${i}`); };
    poner('2026-12-24', 3); poner('2026-12-18', 1); poner('2026-12-17', 2);
    const cookie = await s.entrar();
    for (const [dias, barras] of [[7, 7], [30, 30], [90, 13]]) {
      const pagina = await (await s.pedir(`/panel?dias=${dias}`, { cookie })).text();
      assert.equal(pagina.match(/data-lectura/g).length, barras);
      assert.doesNotMatch(pagina, /NaN|undefined|Infinity/);
    }
    const semana = await (await s.pedir('/panel?dias=7', { cookie })).text();
    assert.match(semana, /<span>Visitas<\/span><strong>4<\/strong><small class="sube">100% más que antes/);
  });
  test('los trabajos cambian de orden y se ocultan', async () => {
    const cookie = await s.entrar();
    const lista = s.db.prepare('SELECT clave, titulo, texto, visible FROM trabajos ORDER BY orden').all().map((t) => ({ ...t, visible: Boolean(t.visible) }));
    assert.equal((await s.pedir('/panel/trabajos', { cookie, json: { trabajos: lista.slice(1) } })).status, 400);
    lista[0].visible = false; lista[3].visible = true; lista[1].titulo = 'Caja nueva';
    assert.equal((await s.pedir('/panel/trabajos', { cookie, json: { trabajos: lista } })).status, 200);
    const inicio = await (await s.pedir('/')).text();
    assert.match(inicio, /Caja nueva/);
    assert.match(inicio, /Videojuegos/);
    assert.ok(!inicio.includes('t-sitia'));
    assert.equal((await s.pedir('/sitia')).status, 404);
  });
});

describe('datos', () => {
  test('importa una sola vez los mensajes del sitio anterior y no toca esa base', () => {
    const carpeta = carpetaNueva();
    const vieja = new Database(join(carpeta, 'portfolio.db'));
    vieja.exec("CREATE TABLE contact_messages (id INTEGER PRIMARY KEY, name TEXT, email TEXT, message TEXT, reason TEXT, read INTEGER DEFAULT 0, created_at DATETIME DEFAULT CURRENT_TIMESTAMP); INSERT INTO contact_messages (name, email, message, reason, created_at) VALUES ('Leo', 'leo@example.com', 'Hola', NULL, '2026-03-01 12:00:00')");
    vieja.close();
    abrirBase(carpeta).close();
    const db = abrirBase(carpeta);
    const filas = db.prepare('SELECT * FROM consultas').all();
    assert.equal(filas.length, 1);
    assert.equal(filas[0].creada, Date.parse('2026-03-01T12:00:00Z'));
    assert.equal(db.prepare('SELECT COUNT(*) FROM correos').pluck().get(), 0);
    db.close();
  });
  test('hace una copia por día que se puede abrir', async () => {
    const carpeta = carpetaNueva();
    const db = abrirBase(carpeta);
    let ahora = Date.parse('2026-12-24T01:00:00-03:00');
    const respaldar = crearRespaldo(db, carpeta, { reloj: () => ahora });
    assert.equal(await respaldar(), true);
    assert.equal(await respaldar(), false);
    ahora = Date.parse('2026-12-25T02:00:00-03:00');
    assert.equal(await respaldar(), false, 'espera a las 3');
    ahora = Date.parse('2026-12-25T03:00:00-03:00');
    assert.equal(await respaldar(), true);
    const copias = readdirSync(join(carpeta, 'respaldos'));
    assert.deepEqual(copias.sort(), ['sitio-2026-12-24.db', 'sitio-2026-12-25.db']);
    const copia = new Database(join(carpeta, 'respaldos', copias[1]), { readonly: true });
    assert.equal(copia.prepare('SELECT COUNT(*) FROM trabajos').pluck().get(), 4);
    copia.close();
    assert.equal(Number(leerAjuste(db, 'ultima_copia')), ahora);
    db.close();
  });
});
