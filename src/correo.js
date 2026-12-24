import nodemailer from 'nodemailer';
import { guardarAjuste } from './db.js';
import { html } from './html.js';

const MINUTO = 60_000;
const ESPERAS = [1, 5, 30, 120, 720].map((m) => m * MINUTO);
const COPIAS_POR_DIA = 40;

function contenido(clase, c, config) {
  const cuerpo = (titulo, partes) => html`<!doctype html><html lang="es"><body style="margin:0;padding:24px;background:#F1F4F5;font-family:Arial,sans-serif;color:#10202B;font-size:16px;line-height:1.5"><div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:28px"><h1 style="margin:0 0 16px;font-size:22px">${titulo}</h1>${partes}</div></body></html>`.toString();
  const mensaje = html`<p style="margin:16px 0;padding:16px;background:#F1F4F5;border-radius:8px;white-space:pre-wrap">${c.mensaje}</p>`;
  if (clase === 'aviso') {
    const link = `${config.urlSitio}/panel/consultas/${c.id}`;
    return {
      to: config.correo.para,
      replyTo: { name: c.nombre, address: c.mail },
      subject: `Nueva consulta de ${c.nombre}: ${c.tema}`,
      text: `${c.nombre} <${c.mail}>\n${c.tema}\nLlegó desde: ${c.origen}\n\n${c.mensaje}\n\nPodés responder este mail directamente.\nVer en el panel: ${link}`,
      html: cuerpo(`${c.nombre} te escribió`, html`<p style="margin:0">${c.tema}<br>${c.mail}<br>Llegó desde: ${c.origen}</p>${mensaje}<p>Podés responder este mail directamente. <a href="${link}">Ver en el panel</a></p>`),
    };
  }
  return {
    to: { name: c.nombre, address: c.mail },
    replyTo: config.correo.para,
    subject: 'Recibí tu consulta',
    text: `Hola, ${c.nombre}:\n\nRecibí tu consulta y te respondo a esta dirección. Esta es una copia de lo que escribiste:\n\n${c.mensaje}\n\nFrancisco Montiron\n${config.urlSitio}\n\nSi no escribiste vos, ignorá este mail.`,
    html: cuerpo('Recibí tu consulta', html`<p style="margin:0">Hola, ${c.nombre}: te respondo a esta dirección. Esta es una copia de lo que escribiste.</p>${mensaje}<p>Francisco Montiron<br><a href="${config.urlSitio}">${config.urlSitio}</a></p><p style="font-size:14px;color:#46565F">Si no escribiste vos, ignorá este mail.</p>`),
  };
}

export function crearCorreo(db, config, consultas, { reloj = Date.now, transporte } = {}) {
  const c = config.correo;
  const listo = Boolean(transporte || (c.host && c.para && c.de));
  const smtp = transporte ?? (listo ? nodemailer.createTransport({
    host: c.host, port: c.puerto, secure: c.puerto === 465,
    // Fuera de la máquina local nunca se manda la clave sin cifrar.
    requireTLS: c.puerto !== 465 && Boolean(c.usuario),
    auth: c.usuario ? { user: c.usuario, pass: c.clave } : undefined,
    connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000,
  }) : null);
  const de = { name: 'Francisco Montiron', address: c.de };
  let trabajando = null;

  async function mandar(correo) {
    const consulta = db.prepare('SELECT * FROM consultas WHERE id = ?').get(correo.consulta_id);
    if (!consulta) return;
    try {
      await smtp.sendMail({ from: de, ...contenido(correo.clase, consulta, config) });
      db.prepare("UPDATE correos SET estado = 'enviado', error = NULL, intentos = intentos + 1 WHERE id = ?").run(correo.id);
      if (db.prepare('SELECT 1 FROM consultas WHERE id = ?').get(consulta.id)) {
        consultas.anotar(consulta.id, correo.clase === 'aviso' ? 'El aviso salió hacia tu correo.' : 'Se le mandó una copia.');
      }
      if (correo.clase === 'aviso') guardarAjuste(db, 'ultimo_aviso', reloj());
    } catch (error) {
      const espera = ESPERAS[correo.intentos];
      db.prepare('UPDATE correos SET estado = ?, intentos = intentos + 1, proximo = ?, error = ? WHERE id = ?')
        .run(espera ? 'pendiente' : 'fallo', reloj() + (espera ?? 0), String(error.message).slice(0, 300), correo.id);
      console.error(`No salió el correo ${correo.id} (${correo.clase}): ${error.message}`);
    }
  }

  async function vaciar() {
    const pendientes = db.prepare("SELECT * FROM correos WHERE estado = 'pendiente' AND proximo <= ? ORDER BY clase, id LIMIT 20").all(reloj());
    for (const correo of pendientes) await mandar(correo);
  }

  return {
    listo,
    /** Manda lo pendiente. Si ya hay una vuelta en curso, espera esa y hace otra. */
    procesar() {
      if (!listo) return Promise.resolve();
      trabajando = (trabajando ?? Promise.resolve()).then(vaciar).catch((e) => console.error('Cola de correo:', e));
      return trabajando;
    },
    /** El formulario manda copias a direcciones que escribe cualquiera: hay un tope diario. */
    puedeCopiar: () => listo && db.prepare("SELECT COUNT(*) FROM correos m JOIN consultas q ON q.id = m.consulta_id WHERE m.clase = 'copia' AND q.creada > ?").pluck().get(reloj() - 86_400_000) < COPIAS_POR_DIA,
    async reintentar(consultaId) {
      db.prepare("UPDATE correos SET estado = 'pendiente', intentos = 0, proximo = ? WHERE consulta_id = ? AND estado <> 'enviado'").run(reloj(), consultaId);
      await this.procesar();
    },
    async probar() {
      if (!listo) return { bien: false, detalle: 'Faltan los datos del correo en el servidor.' };
      try {
        await smtp.sendMail({ from: de, to: c.para, subject: 'Prueba del portfolio', text: 'Si leés esto, los avisos de consultas llegan bien.' });
        return { bien: true, detalle: `La prueba salió hacia ${c.para}. Fijate que haya llegado, también en spam.` };
      } catch (error) {
        return { bien: false, detalle: `No salió: ${error.message}` };
      }
    },
    sinEntregar: () => db.prepare("SELECT COUNT(*) FROM correos WHERE clase = 'aviso' AND estado <> 'enviado'").pluck().get(),
  };
}
