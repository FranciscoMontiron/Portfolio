import { ETAPAS } from '../consultas.js';
import { cuando, duracion } from '../fechas.js';
import { crudo, html } from '../html.js';
import { recurso } from './base.js';

const base = (titulo, cuerpo) => html`<!doctype html>
<html lang="es-AR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${titulo}. Panel</title>
<link rel="icon" href="${recurso('icono.svg')}" type="image/svg+xml">
<style>@font-face{font-family:Archivo;src:url("${crudo(recurso('fuentes/archivo.woff2'))}") format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap}</style>
<link rel="stylesheet" href="${recurso('panel.css')}">
<script src="${recurso('panel.js')}" defer></script>
</head>
<body>${cuerpo}</body>
</html>`.toString();

const SECCIONES = [['Resumen', '/panel'], ['Consultas', '/panel/consultas'], ['Trabajos', '/panel/trabajos']];
const marco = (actual, contenido, aviso) => base(actual, html`<div class="panel">
<aside>
<div class="quien"><strong>Francisco Montiron</strong><span>Panel privado</span></div>
<nav aria-label="Panel">${SECCIONES.map(([nombre, href]) => html`<a href="${href}"${nombre === actual ? html` aria-current="page"` : ''}>${nombre}</a>`)}</nav>
<div class="abajo"><a href="/">Ver el sitio</a><form method="post" action="/panel/salir"><button>Salir</button></form></div>
</aside>
<main>
${aviso ? html`<p class="cartel ${aviso.bien ? 'bien' : 'mal'}" role="status">${aviso.detalle}</p>` : ''}
${contenido}
</main>
</div>`);

export const paginaEntrar = ({ falta, habilitado }) => base('Entrar', html`<main class="entrar">
<h1>Panel privado</h1>
${habilitado ? html`<form method="post" action="/panel/entrar">
<input type="text" name="usuario" value="francisco" autocomplete="username" hidden>
<label for="clave">Clave</label>
<input id="clave" name="clave" type="password" autocomplete="current-password" required autofocus${falta ? html` aria-invalid="true" aria-describedby="falta"` : ''}>
${falta ? html`<p id="falta" class="cartel mal" role="alert">${falta}</p>` : ''}
<button class="boton">Entrar</button>
</form>` : html`<p class="cartel mal">El panel está cerrado: falta definir en el servidor una clave de 12 caracteres o más (ADMIN_PASSWORD).</p>`}
<a href="/">Volver al sitio</a>
</main>`);

/* ---------- Resumen ---------- */
const porcentaje = (c, t) => (t ? ((c / t) * 100).toFixed(1).replace('.', ',') : '0');
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
function comparar(ahora, antes) {
  if (!antes) return { texto: 'Sin período anterior', tono: '' };
  const p = Math.round((ahora / antes - 1) * 100);
  return p === 0 ? { texto: 'Igual que antes', tono: '' } : { texto: `${Math.abs(p)}% ${p < 0 ? 'menos' : 'más'} que antes`, tono: p < 0 ? 'baja' : 'sube' };
}

export function paginaResumen({ dias, visitas: v, consultas: c, correo, ultimaCopia, ultimoIngreso, ahora, aviso }) {
  const max = Math.max(...v.serie, 1);
  const rotulo = (i) => {
    const atras = v.serie.length - 1 - i;
    if (atras < 2) return v.semanal ? ['Esta semana', 'Semana pasada'][atras] : ['Hoy', 'Ayer'][atras];
    return `Hace ${atras} ${v.semanal ? 'semanas' : 'días'}`;
  };
  const difConsultas = c.total - c.antes;
  const cambio = comparar(v.total, v.antes);
  const cifras = [
    ['Visitas', v.total, cambio.texto, cambio.tono],
    ['Consultas', c.total, difConsultas === 0 ? 'Igual que antes' : `${Math.abs(difConsultas)} ${difConsultas > 0 ? 'más' : 'menos'} que antes`, difConsultas > 0 ? 'sube' : difConsultas < 0 ? 'baja' : ''],
    ['Escriben cada 100', porcentaje(c.total, v.total), v.antes ? `Antes, ${porcentaje(c.antes, v.antes)}` : 'Sin período anterior', ''],
    ['Tu tiempo de respuesta', c.respuesta === null ? 'Sin datos' : duracion(c.respuesta), c.respuestaAntes === null ? 'Hasta que la pasás de Nueva' : `Antes, ${duracion(c.respuestaAntes)}`, ''],
  ];
  const pasos = [['Entraron', v.total], ['Probaron la caja, el mapa o SITIA', v.usaron], ['Leyeron un caso', v.leyeron], ['Escribieron', c.total]];
  const origenes = [...v.origenes];
  for (const origen of Object.keys(c.porOrigen)) if (!origenes.some((o) => o.origen === origen)) origenes.push({ origen, visitas: 0 });
  const pico = Math.max(...v.serie);
  return marco('Resumen', html`<div class="titulo"><h1>Resumen</h1>
<nav class="opciones" aria-label="Período">${[7, 30, 90].map((d) => html`<a href="/panel?dias=${d}"${d === dias ? html` aria-current="true"` : ''}>${d} días</a>`)}</nav></div>
${c.nuevas || correo.sinEntregar ? html`<div class="pendiente"><span>${c.nuevas ? html`<strong>${c.nuevas === 1 ? '1 consulta espera respuesta.' : `${c.nuevas} consultas esperan respuesta.`}</strong> ` : ''}${correo.sinEntregar ? `${plural(correo.sinEntregar, 'aviso', 'avisos')} a tu correo sin salir.` : ''}</span><a href="/panel/consultas">Ver consultas</a></div>` : ''}
<section class="tarjeta cifras" aria-label="Cifras del período">${cifras.map(([nombre, valor, texto, tono]) => html`<div><span>${nombre}</span><strong>${valor}</strong><small class="${tono}">${texto}</small></div>`)}</section>
<section class="tarjeta"><div class="grafico-titulo"><h2>${v.semanal ? 'Visitas por semana' : 'Visitas por día'}</h2><span class="lectura" data-pico="Pico: ${pico}">Pico: ${pico}</span></div>
<div class="grafico" role="img" aria-label="Total ${v.total} visitas, máximo ${pico}.">${v.serie.map((n, i) => html`<div data-lectura="${rotulo(i)}: ${plural(n, 'visita', 'visitas')}"><i style="height:${((n / max) * 100).toFixed(1)}%"></i></div>`)}</div>
<div class="grafico-pie"><span>${rotulo(0)}</span><span>${rotulo(v.serie.length - 1)}</span></div></section>
<div class="tres">
<section class="tarjeta"><h2>De la visita a la consulta</h2><div class="pasos">${pasos.map(([nombre, n]) => html`<div><span>${nombre}</span><strong>${n}</strong><i><b style="width:${v.total ? Math.min(100, (n / v.total) * 100).toFixed(1) : 0}%"></b></i></div>`)}</div></section>
<section class="tarjeta"><h2>De dónde vienen</h2>${origenes.length ? html`<table><thead><tr><th scope="col">Origen</th><th scope="col">Visitas</th><th scope="col">Consultas</th></tr></thead><tbody>${origenes.slice(0, 8).map((o) => html`<tr><th scope="row">${o.origen}</th><td>${o.visitas}</td><td><strong>${c.porOrigen[o.origen] ?? 0}</strong></td></tr>`)}</tbody></table>` : html`<p class="suave">Todavía no hay visitas en este período.</p>`}</section>
<section class="tarjeta"><h2>Estado del sitio</h2><dl class="estado">
<div><dt>Avisos por mail</dt><dd class="${!correo.listo || correo.sinEntregar ? 'baja' : 'sube'}">${!correo.listo ? 'Sin configurar' : correo.sinEntregar ? `${correo.sinEntregar} sin entregar` : 'Funcionando'}</dd></div>
<div><dt>Último aviso enviado</dt><dd>${correo.ultimo ? cuando(correo.ultimo, ahora) : 'Ninguno'}</dd></div>
<div><dt>Copia de seguridad</dt><dd class="${ultimaCopia && ahora - ultimaCopia < 172_800_000 ? 'sube' : 'baja'}">${ultimaCopia ? cuando(ultimaCopia, ahora) : 'Ninguna'}</dd></div>
<div><dt>Último ingreso al panel</dt><dd>${ultimoIngreso ? cuando(ultimoIngreso, ahora) : 'Ninguno'}</dd></div>
</dl>${correo.listo ? html`<form method="post" action="/panel/correo/probar"><button class="boton borde">Mandarme un mail de prueba</button></form>` : ''}</section>
</div>
<p class="suave">Cada persona cuenta una vez por día. No se usan cookies para contar ni se guarda la IP. Los navegadores donde entraste al panel y los robots conocidos no suman.</p>`, aviso);
}

/* ---------- Consultas ---------- */
const TONOS = { Nueva: 'nueva', 'En conversación': 'charla', Presupuestada: 'presupuesto', Ganada: 'ganada' };

function detalle(m, correo, ahora) {
  const asunto = encodeURIComponent(`Re: tu consulta (${m.tema})`);
  const fallo = m.aviso && m.aviso.estado !== 'enviado' && (!correo.listo || m.aviso.intentos > 0);
  return html`<article class="tarjeta consulta">
<div class="consulta-titulo"><div><h2>${m.nombre}</h2><span class="suave">${m.mail}</span></div><a class="boton" href="mailto:${encodeURIComponent(m.mail).replace('%40', '@')}?subject=${asunto}">Responder por mail</a></div>
<form class="etapas" method="post" action="/panel/consultas/${m.id}/etapa" role="group" aria-label="Etapa de la consulta">${ETAPAS.map((e) => html`<button name="etapa" value="${e}" aria-pressed="${e === m.etapa ? 'true' : 'false'}">${e}</button>`)}</form>
<p class="mensaje">${m.mensaje}</p>
${fallo ? html`<div class="cartel mal fallo"><span><strong>El aviso a tu correo no salió.</strong> La consulta está guardada acá.${correo.listo ? '' : ' Falta configurar el correo.'}</span>${correo.listo ? html`<form method="post" action="/panel/consultas/${m.id}/reintentar"><button class="boton rojo">Reintentar</button></form>` : ''}</div>` : ''}
<div class="dos">
<section><h3>Historial</h3><ol>${m.historial.map((h) => html`<li><span class="suave">${cuando(h.momento, ahora)}</span>${h.texto}</li>`)}</ol></section>
<section><form class="nota" method="post" action="/panel/consultas/${m.id}/nota"><label for="nota">Nota privada</label><textarea id="nota" name="nota" rows="4" maxlength="2000" required></textarea><button class="boton borde">Guardar nota</button></form></section>
</div>
<form class="borrar" method="post" action="/panel/consultas/${m.id}/borrar" data-confirmar="¿Borrar la consulta de ${m.nombre}? No se puede deshacer."><button>Borrar esta consulta</button></form>
</article>`;
}

export function paginaConsultas({ lista, cantidades, etapa, abierta, correo, ahora, aviso }) {
  const total = Object.values(cantidades).reduce((a, b) => a + b, 0);
  const filtro = etapa ? `?etapa=${encodeURIComponent(etapa)}` : '';
  return marco('Consultas', html`<div class="titulo"><h1>Consultas</h1>
<nav class="opciones" aria-label="Filtrar por etapa"><a href="/panel/consultas"${etapa ? '' : html` aria-current="true"`}>Todas <small>${total}</small></a>${ETAPAS.map((e) => html`<a href="/panel/consultas?etapa=${encodeURIComponent(e)}"${e === etapa ? html` aria-current="true"` : ''}>${e} <small>${cantidades[e] ?? 0}</small></a>`)}</nav></div>
<div class="columnas">
<div class="tarjeta lista">${lista.length ? lista.map((m) => html`<a href="/panel/consultas/${m.id}${filtro}"${m.id === abierta?.id ? html` aria-current="true"` : ''}><span class="lista-fila"><strong>${m.nombre}</strong><small>${cuando(m.creada, ahora, false)}</small></span><span>${m.tema}</span><b class="etiqueta ${TONOS[m.etapa]}">${m.etapa}</b></a>`) : html`<p class="suave vacia">${total ? 'No hay consultas en esta etapa.' : 'Todavía no llegó ninguna consulta. Cuando alguien escriba, aparece acá.'}</p>`}</div>
${abierta ? detalle(abierta, correo, ahora) : ''}
</div>`, aviso);
}

/* ---------- Trabajos ---------- */
const MUESTRAS = { sitia: ['claro', 'sitia-resultados.webp'], caja: ['oscuro', ''], agencia: ['verde', 'ficha.webp'], videojuegos: ['claro', ''] };
export const paginaTrabajos = ({ trabajos }) => marco('Trabajos', html`<div class="titulo"><h1>Trabajos</h1><div class="publicar"><span class="suave" role="status" id="estado">Todo publicado</span><button type="button" class="boton" id="publicar" disabled>Publicar cambios</button></div></div>
<div class="columnas" id="editor">
<div class="tarjeta lista angosta"><div id="trabajos"></div><p class="suave vacia">El sitio los muestra en este orden.</p></div>
<div class="tarjeta edicion">
<p><label for="titulo">Título</label><input id="titulo" type="text" maxlength="160"></p>
<p><label for="texto">Qué resuelve, en palabras simples</label><textarea id="texto" rows="4" maxlength="1000"></textarea></p>
<div class="mostrar"><span><strong id="l-mostrar">Mostrar en el sitio</strong><small class="suave">Si lo ocultás, no se borra.</small></span><button type="button" role="switch" aria-labelledby="l-mostrar" id="visible"><i></i></button></div>
<section><h2>Así se ve en el sitio</h2><div id="muestra"><div><strong></strong><p></p></div><img alt="" hidden></div></section>
</div>
</div>
<script type="application/json" id="datos">${crudo(JSON.stringify(trabajos.map(({ clave, titulo, texto, visible }) => ({ clave, titulo, texto, visible, fondo: MUESTRAS[clave]?.[0] ?? 'claro', imagen: MUESTRAS[clave]?.[1] ? recurso(`img/${MUESTRAS[clave][1]}`) : '' }))).replace(/</g, '\\u003c'))}</script>`);
