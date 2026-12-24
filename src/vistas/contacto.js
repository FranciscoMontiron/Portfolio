import { TEMAS } from '../consultas.js';
import { html } from '../html.js';
import { GITHUB, LINKEDIN, cabecera, pagina } from './base.js';

const formulario = ({ datos = {}, campo, falta }) => {
  const error = (nombre) => (campo === nombre ? html` aria-invalid="true" aria-describedby="falta"` : '');
  return html`<form method="post" action="/contacto" class="formulario" novalidate>
<fieldset><legend>¿Qué buscás?</legend><div class="temas">
${TEMAS.map((t) => html`<label><input type="radio" name="tema" value="${t}"${t === (datos.tema ?? TEMAS[0]) ? html` checked` : ''}><span>${t}</span></label>`)}
</div></fieldset>
<div class="dos">
<p><label for="nombre">Nombre</label><input id="nombre" name="nombre" type="text" autocomplete="name" maxlength="120" required value="${datos.nombre ?? ''}"${error('nombre')}></p>
<p><label for="mail">Mail</label><input id="mail" name="mail" type="email" autocomplete="email" maxlength="200" required value="${datos.mail ?? ''}"${error('mail')}></p>
</div>
<p><label for="mensaje">¿Cómo lo hacés hoy y qué te complica?</label><textarea id="mensaje" name="mensaje" rows="5" maxlength="5000" required${error('mensaje')}>${datos.mensaje ?? ''}</textarea></p>
<p class="trampa" aria-hidden="true"><label for="empresa">No completes este campo</label><input id="empresa" name="empresa" type="text" tabindex="-1" autocomplete="off"></p>
<p id="falta" class="falta-aviso" role="alert"${falta ? '' : html` hidden`}>${falta ?? ''}</p>
<button class="boton" type="submit">Enviar mensaje</button>
<p class="privacidad">Uso tus datos solo para responderte. Junto con el mensaje guardo desde qué página llegaste y qué viste hoy en este sitio.</p>
</form>`;
};

const recibido = ({ datos, copia }) => html`<div class="recibido" role="status">
<svg aria-hidden="true" width="56" height="56" viewBox="0 0 56 56" fill="none"><circle cx="28" cy="28" r="28" fill="#D1FAE5"/><path d="M17 29l8 8 15-17" stroke="#065F46" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>
<h2>Recibí tu mensaje, ${datos.nombre}</h2>
<p>Quedó guardado. ${copia ? html`Te mando una copia a <strong>${datos.mail}</strong> y te respondo a esa dirección.` : html`Te respondo a <strong>${datos.mail}</strong>.`}</p>
<a class="boton borde" href="/contacto">Escribir otro mensaje</a>
</div>`;

export const paginaContacto = ({ config, enviado, ...estado }) => pagina({
  config, ruta: '/contacto', clase: 'p-contacto', indexar: !enviado && !estado.falta,
  titulo: enviado ? 'Recibí tu mensaje' : estado.falta ? 'Falta un dato. Contacto' : 'Contacto, Francisco Montiron',
  descripcion: 'Contame qué hacés hoy y qué te complica. No hace falta que sepas de sistemas.',
  cuerpo: html`<div class="marco">
${cabecera([['Soluciones', '/#soluciones']])}
<main class="contacto" id="contenido">
<div class="contacto-texto"><h1>Contame qué necesitás</h1><p>Alcanza con explicar qué hacés hoy y qué te complica. No hace falta que sepas de sistemas.</p><div class="acciones"><a class="enlace" href="${LINKEDIN}">LinkedIn</a><a class="enlace" href="${GITHUB}">GitHub</a></div></div>
<div class="tarjeta">${enviado ? recibido(estado) : formulario(estado)}</div>
</main>
</div>`,
});

export const paginaMensaje = ({ config, titulo, texto }) => pagina({
  config, ruta: '/', clase: 'p-contacto', indexar: false, titulo, descripcion: texto,
  cuerpo: html`<div class="marco">${cabecera([['Contacto', '/contacto']])}<main class="aviso-pagina" id="contenido"><h1>${titulo}</h1><p>${texto}</p><a class="boton" href="/">Ir al inicio</a></main></div>`,
});
