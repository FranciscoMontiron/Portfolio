import compression from 'compression';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { ETAPAS, crearConsultas, validarConsulta } from './consultas.js';
import { crearCorreo } from './correo.js';
import { leerAjuste } from './db.js';
import { crearLimite, crearSesiones, leerCookies } from './sesion.js';
import { crearTrabajos } from './trabajos.js';
import { crearVisitas } from './visitas.js';
import { paginaAgencia, paginaSitia } from './vistas/casos.js';
import { paginaContacto, paginaMensaje } from './vistas/contacto.js';
import { inicio } from './vistas/inicio.js';
import { paginaConsultas, paginaEntrar, paginaResumen, paginaTrabajos } from './vistas/panel.js';

const PUBLICO = fileURLToPath(new URL('../publico', import.meta.url));
const CSP = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const HORA = 3_600_000;

export function crearApp({ db, config, reloj = Date.now, transporte }) {
  const app = express();
  const hostPropio = new URL(config.urlSitio).hostname;
  const consultas = crearConsultas(db, { reloj });
  const correo = crearCorreo(db, config, consultas, { reloj, transporte });
  const visitas = crearVisitas(db, { hostPropio, reloj });
  const sesiones = crearSesiones(db, config, { reloj });
  const trabajos = crearTrabajos(db);
  const limiteClave = crearLimite({ maximo: 8, ventana: HORA / 4, reloj });
  const limiteConsultas = crearLimite({ maximo: 5, ventana: HORA, reloj });
  const limiteVisitas = crearLimite({ maximo: 120, ventana: HORA, reloj });
  const quien = (req) => ({ ip: req.ip, agente: req.get('user-agent') });
  const visible = (clave) => trabajos.listar().some((t) => t.clave === clave && t.visible);

  app.disable('x-powered-by');
  app.set('trust proxy', config.produccion ? 1 : false); // Traefik
  app.use((req, res, next) => {
    if (config.produccion && req.hostname === `www.${hostPropio}`) return res.redirect(301, config.urlSitio + req.originalUrl);
    res.set({ 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' });
    if (config.produccion) res.set('Strict-Transport-Security', 'max-age=31536000');
    next();
  });
  app.use(compression());
  app.use(express.static(PUBLICO, {
    index: false,
    setHeaders: (res) => res.set('Cache-Control', res.req.query.v ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'),
  }));
  app.use((req, res, next) => { res.set('Cache-Control', 'no-cache'); next(); });

  // Ningún otro sitio puede enviar formularios en nombre de quien visita.
  app.use((req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD') return next();
    let origen = null;
    try { origen = new URL(req.get('origin')).host; } catch { /* sin origen válido */ }
    if (origen !== req.get('host')) return res.status(403).type('txt').send('Origen no permitido');
    next();
  });
  app.use(express.urlencoded({ extended: false, limit: '40kb' }));
  app.use(express.json({ limit: '40kb' }));

  /* ---------- Sitio público ---------- */
  app.get('/', (req, res) => res.send(inicio({ config, trabajos: trabajos.listar() })));
  app.get('/sitia', (req, res, next) => (visible('sitia') ? res.send(paginaSitia({ config })) : next()));
  app.get('/agencia', (req, res, next) => (visible('agencia') ? res.send(paginaAgencia({ config, conCaja: visible('caja') })) : next()));
  app.get('/contacto', (req, res) => res.send(paginaContacto({ config })));

  app.post('/contacto', (req, res) => {
    const { datos, campo, falta } = validarConsulta(req.body);
    if (req.body?.empresa) return res.send(paginaContacto({ config, enviado: true, datos })); // Lo completó un robot
    if (falta) return res.status(422).send(paginaContacto({ config, datos, campo, falta }));
    if (limiteConsultas.lleno(req.ip)) {
      return res.status(429).send(paginaContacto({ config, datos, falta: 'Mandaste varios mensajes seguidos. Probá de nuevo en una hora.' }));
    }
    const conCopia = correo.puedeCopiar();
    const { repetida } = consultas.guardar(datos, visitas.recorrido(quien(req)), conCopia);
    if (!repetida) limiteConsultas.sumar(req.ip);
    correo.procesar();
    res.send(paginaContacto({ config, enviado: true, datos, copia: conCopia }));
  });

  app.post('/api/visita', (req, res) => {
    const propia = leerCookies(req).no_contar || sesiones.activa(req);
    if (!propia && !limiteVisitas.lleno(req.ip)) {
      limiteVisitas.sumar(req.ip);
      const { pagina, uso, referente, etiqueta } = req.body ?? {};
      visitas.registrar({ ...quien(req), pagina, uso, referente, etiqueta });
    }
    res.status(204).end();
  });

  app.get('/salud', (req, res) => {
    db.prepare('SELECT 1').get();
    res.json({ estado: 'bien' });
  });
  app.get('/robots.txt', (req, res) => res.type('txt').send(`User-agent: *\nDisallow: /panel\n\nSitemap: ${config.urlSitio}/sitemap.xml\n`));
  app.get('/sitemap.xml', (req, res) => {
    const rutas = ['/', ...(visible('sitia') ? ['/sitia'] : []), ...(visible('agencia') ? ['/agencia'] : []), '/contacto'];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rutas.map((r) => `<url><loc>${config.urlSitio}${r}</loc></url>`).join('')}</urlset>`);
  });

  /* ---------- Panel ---------- */
  const panel = express.Router();
  panel.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  panel.get('/entrar', (req, res) => (sesiones.activa(req) ? res.redirect('/panel') : res.send(paginaEntrar({ habilitado: sesiones.habilitado }))));
  panel.post('/entrar', (req, res) => {
    const rechazar = (codigo, falta) => res.status(codigo).send(paginaEntrar({ habilitado: sesiones.habilitado, falta }));
    if (limiteClave.lleno(req.ip)) return rechazar(429, 'Demasiados intentos. Esperá 15 minutos.');
    if (!sesiones.claveCorrecta(req.body?.clave)) {
      limiteClave.sumar(req.ip);
      return rechazar(401, 'La clave no es correcta.');
    }
    limiteClave.limpiar(req.ip);
    sesiones.abrir(res);
    res.redirect(303, '/panel');
  });
  // De acá para abajo, todo pide sesión.
  panel.use((req, res, next) => (sesiones.activa(req) ? next() : res.redirect(303, '/panel/entrar')));

  const estadoCorreo = () => ({ listo: correo.listo, sinEntregar: correo.sinEntregar(), ultimo: Number(leerAjuste(db, 'ultimo_aviso')) || null });
  const verResumen = (req, res, aviso) => {
    const dias = [7, 30, 90].includes(Number(req.query.dias)) ? Number(req.query.dias) : 30;
    res.send(paginaResumen({
      dias, aviso, ahora: reloj(), visitas: visitas.resumen(dias), consultas: consultas.resumen(dias), correo: estadoCorreo(),
      ultimaCopia: Number(leerAjuste(db, 'ultima_copia')) || null, ultimoIngreso: Number(leerAjuste(db, 'ultimo_ingreso')) || null,
    }));
  };
  panel.get('/', (req, res) => verResumen(req, res));
  panel.post('/correo/probar', async (req, res) => verResumen(req, res, await correo.probar()));
  panel.post('/salir', (req, res) => { sesiones.cerrar(req, res); res.redirect(303, '/panel/entrar'); });

  panel.param('id', (req, res, next, id) => (/^\d{1,12}$/.test(id) ? next() : next('route')));
  const verConsultas = (req, res, next) => {
    const etapa = ETAPAS.includes(req.query.etapa) ? req.query.etapa : null;
    const lista = consultas.listar(etapa);
    const id = req.params.id ? Number(req.params.id) : lista[0]?.id;
    const abierta = id ? consultas.ver(id) : null;
    if (req.params.id && !abierta) return next();
    res.send(paginaConsultas({ lista, etapa, abierta, cantidades: consultas.cantidades(), correo: estadoCorreo(), ahora: reloj() }));
  };
  panel.get('/consultas', verConsultas);
  panel.get('/consultas/:id', verConsultas);
  const accion = (hacer) => async (req, res) => {
    await hacer(Number(req.params.id), req.body ?? {});
    res.redirect(303, `/panel/consultas/${req.params.id}`);
  };
  panel.post('/consultas/:id/etapa', accion((id, { etapa }) => consultas.cambiarEtapa(id, etapa)));
  panel.post('/consultas/:id/nota', accion((id, { nota }) => consultas.agregarNota(id, nota)));
  panel.post('/consultas/:id/reintentar', accion((id) => correo.reintentar(id)));
  panel.post('/consultas/:id/borrar', (req, res) => { consultas.borrar(Number(req.params.id)); res.redirect(303, '/panel/consultas'); });

  panel.get('/trabajos', (req, res) => res.send(paginaTrabajos({ trabajos: trabajos.listar() })));
  panel.post('/trabajos', (req, res) => (trabajos.publicar(req.body?.trabajos) ? res.json({ bien: true }) : res.status(400).json({ bien: false })));
  app.use('/panel', panel);

  app.use((req, res) => res.status(404).send(paginaMensaje({ config, titulo: 'Esta página no existe', texto: 'Puede que el link esté mal escrito o que la página ya no esté.' })));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const codigo = error.status >= 400 && error.status < 500 ? error.status : 500;
    if (codigo === 500) console.error(`${req.method} ${req.path}:`, error);
    res.status(codigo).send(paginaMensaje({ config, titulo: 'Algo salió mal', texto: 'No pude completar el pedido. Probá de nuevo en un rato.' }));
  });

  return { app, correo };
}
