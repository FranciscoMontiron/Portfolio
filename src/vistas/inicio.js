import { argentina, vecinos } from '../datos/contorno.js';
import { destinos } from '../datos/destinos.js';
import { html } from '../html.js';
import { GITHUB, LINKEDIN, cabecera, cierre, img, pagina } from './base.js';

/* ---------- SITIA ---------- */
const TEMAS_PARCIAL = [['Integrales por partes', 14, 'verde'], ['Límites', 5, 'azul'], ['Derivadas', 3, 'violeta'], ['Ninguno, vamos bien', 2, 'amarillo']];
const TOTAL = TEMAS_PARCIAL.reduce((a, t) => a + t[1], 0);

const sitia = (t) => html`<section class="sitia marco" aria-labelledby="t-sitia">
<div class="encabezado">
<h2 id="t-sitia" class="titulo-grande">${t.titulo}</h2>
<p class="bajada">${t.texto}</p>
</div>
<div class="demo-voto" data-demo="sitia">
<div class="demo-celular">
<p class="demo-rotulo">Probalo: contestá como estudiante</p>
<div class="celular">
<p class="celular-pregunta">¿Qué tema repasamos antes del parcial?</p>
<div class="celular-opciones" role="group" aria-label="Opciones para responder">
${TEMAS_PARCIAL.map(([nombre, votos, color], i) => html`<button type="button" aria-pressed="false" data-votos="${votos}"><span class="letra ${color}" aria-hidden="true">${'ABCD'[i]}</span><span>${nombre}</span></button>`)}
</div>
</div>
</div>
<div class="demo-aula">
<p class="demo-rotulo">Esto ve el docente en la pantalla del aula</p>
<div class="barras">
${TEMAS_PARCIAL.map(([nombre, votos]) => { const p = Math.round((votos / TOTAL) * 100); return html`<div class="barra"><span>${nombre}</span><strong>${p}%</strong><i aria-hidden="true"><b style="width:${p}%"></b></i></div>`; })}
</div>
<p class="demo-lectura" aria-live="polite"><strong>${TOTAL} respuestas.</strong> <span>Más de la mitad del curso pide repasar integrales.</span></p>
<p class="demo-nota">Los votos de esta demostración son de ejemplo.</p>
</div>
</div>
<div class="sitia-uso">
<p>Ya se usa en clases reales: 14 materias, 45 encuestas y más de 600 participaciones hasta noviembre de 2026.</p>
<div class="acciones"><a class="boton" href="/sitia">Ver SITIA por dentro</a><a class="enlace" href="https://sitia.cloud">Abrir sitia.cloud</a></div>
</div>
</section>`;

/* ---------- Caja ---------- */
const FUNCIONES = [
  ['Encuentra la diferencia', 'Compara lo vendido con lo entregado y señala qué operación explica el monto exacto.'],
  ['Guarda el rastro', 'Cada corrección queda con quién la hizo, cuándo, por qué y qué decía antes.'],
  ['Cruza los cobros', 'Busca en Mercado Pago el cobro de cada venta y separa las que hay que revisar.'],
  ['Evita pagar dos veces', 'Calcula lo que se le debe a cada empleado y traba lo que ya se pagó.'],
];
const tabla = (clase, columnas, filas) => html`<table class="${clase}"><thead><tr>${columnas.map((c) => html`<th scope="col">${c}</th>`)}</tr></thead>
<tbody>${filas.map(({ marca, celdas }) => html`<tr${marca ? html` class="${marca}"` : ''}>${celdas.map((c) => html`<td>${c}</td>`)}</tr>`)}</tbody></table>`;
const fila = (...celdas) => ({ celdas });
const tono = (clase, texto) => html`<span class="tono-${clase}">${texto}</span>`;

const VISTAS_CAJA = [
  html`<div class="caja-totales">
<div><span>Tarjeta</span><strong class="falta">Faltan $18.500</strong><small>Sistema $50.500, entregaron $32.000</small></div>
<div><span>Efectivo</span><strong class="sobra">Sobran $18.500</strong><small>Sistema $71.700, entregaron $90.200</small></div>
</div>
${tabla('t-ventas', ['Venta', 'Detalle', 'Cargada en', 'Monto'], [
    fila('4127', 'Mostrador', 'Tarjeta', '$32.000'), fila('4128', 'Mostrador', 'Efectivo', '$35.500'),
    { marca: 'mirar', celdas: ['4130', 'Pedido por teléfono', 'Tarjeta', '$18.500'] }, fila('4131', 'Mostrador', 'Efectivo', '$36.200')])}
<div class="caja-pie aviso"><strong>Dónde mirar</strong>Falta en tarjeta lo mismo que sobra en efectivo. La venta 4130 se cobró en efectivo y se cargó como tarjeta.</div>`,
  html`<div class="caja-titulo"><strong>Cierre 318, turno tarde</strong><span class="sello">Justificado</span></div>
<ol class="rastro">
<li><time>20:04</time><div><strong>Se cerró la caja</strong>Encargado del turno. Efectivo entregado: $90.200.</div></li>
<li><time>20:04</time><div><strong>El sistema marcó la diferencia</strong>Sobran $18.500 en efectivo y faltan en tarjeta. Sugiere revisar la venta 4130.</div></li>
<li><time>20:26</time><div><strong>Administración corrigió el cierre</strong>Motivo: “La 4130 se cobró en efectivo”.<span class="cambio">Tarjeta declarada <s>$32.000</s> <ins>$50.500</ins></span></div></li>
<li><time>20:27</time><div><strong>Quedó listo para liquidar</strong>El PDF sale con la cuenta completa y la justificación.</div></li>
</ol>`,
  html`<div class="caja-titulo"><strong>Ventas contra Mercado Pago</strong><span>1 para revisar</span></div>
${tabla('t-cobros', ['Venta', 'Monto', 'Qué encontró'], [
    fila('4140', '$32.000', tono('bien', 'Cobro encontrado')), fila('4141 y 4142', '$22.200', tono('bien', 'Un solo pago cubre las dos')),
    fila('4145', '$18.500', tono('info', 'Se cobró por posnet')), fila('4148', '$9.800', tono('gris', 'Venta anulada')),
    { marca: 'mal', celdas: ['4151', '$7.500', 'No aparece el cobro'] }])}`,
  html`<div class="caja-titulo"><strong>Turnos y pagos</strong><span>Saldo a pagar: $64.000</span></div>
${tabla('t-cobros', ['Turno', 'Monto', 'Estado'], [
    fila('Lunes, mañana', '$32.000', tono('gris', 'Pagado, no se puede cambiar')), fila('Martes, mañana', '$32.000', tono('gris', 'Pagado, no se puede cambiar')),
    fila('Jueves, tarde', '$32.000', tono('pend', 'Pendiente de pago')), fila('Viernes, tarde', '$32.000', tono('pend', 'Pendiente de pago'))])}
<div class="caja-pie bien"><strong>Un turno se paga una sola vez</strong>Si alguien intenta pagarlo de nuevo, el sistema no lo deja.</div>`,
];

const caja = (t) => html`<section class="caja" aria-labelledby="t-caja">
<div class="marco">
<div class="encabezado"><h2 id="t-caja">${t.titulo}</h2><p>${t.texto}</p></div>
<div class="selector" data-demo="caja">
<div class="selector-lista">
${FUNCIONES.map(([nombre, texto], i) => html`<button type="button" aria-pressed="${i === 0 ? 'true' : 'false'}"><strong>${nombre}</strong><span>${texto}</span></button>`)}
</div>
<div class="selector-vistas caja-pantalla">${VISTAS_CAJA.map((v, i) => html`<div data-vista${i ? html` hidden` : ''}>${v}</div>`)}</div>
</div>
<p class="nota-clara">Los datos de estas pantallas son de ejemplo.</p>
</div>
</section>`;

/* ---------- Agencia ---------- */
const REGIONES = [[1, 'Costa Atlántica'], [3, 'Sur y Sierras'], [5, 'Córdoba'], [6, 'Cuyo'], [7, 'Litoral y Norte'], [8, 'La Pampa y Patagonia'], [2, 'Servicios cortos']];
const A_LA_IZQUIERDA = new Set(['Claromecó', 'Merlo (San Luis)', 'Mendoza Capital', 'Tornquist', 'Tandil', 'Villa Carlos Paz', 'Villa General Belgrano', 'Norberto de la Riestra', 'Santa Rosa', 'Pila', 'Paraná', 'Posadas']);
const CORRIMIENTO = { 'Mar del Plata': -5, Miramar: 12, Necochea: 26, 'Villa Gesell': 4, 'Mar de Ajó': -4, 'Villa General Belgrano': 8, 'Villa Carlos Paz': -6 };
const salidas = (r) => `Salidas a ${destinos.filter((d) => d.r === r).map((d) => d.n).join(', ').replace(/, ([^,]*)$/, ' y $1')}.`;
const activa = (r) => (r === 1 ? 'activa' : '');

function rotulo(d) {
  const izquierda = A_LA_IZQUIERDA.has(d.n), centro = d.n === 'Necochea';
  const x = centro ? d.x : d.x + (izquierda ? -15 : 15);
  const ancla = centro ? 'middle' : izquierda ? 'end' : 'start';
  return html`<text class="${activa(d.r)}" data-region="${d.r}" x="${x}" y="${(d.y + 6 + (CORRIMIENTO[d.n] ?? 0)).toFixed(1)}" text-anchor="${ancla}">${d.n.replace(/ Capital| \(San Luis\)/, '')}</text>`;
}

const mapa = html`<svg class="mapa" role="img" aria-label="Mapa de Argentina con los recorridos reales desde La Plata" viewBox="60 100 640 740">
<defs><filter id="borde" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="22"/></filter><mask id="fundido" maskUnits="userSpaceOnUse" x="0" y="0" width="760" height="900"><rect x="112" y="152" width="536" height="640" fill="#fff" filter="url(#borde)"/></mask></defs>
<g mask="url(#fundido)"><path d="${vecinos}" fill="#0F5B55" stroke="#1B736B"/><path d="${argentina}" fill="#17766D" stroke="#0B4F4A" stroke-width="1.5"/></g>
<g class="rutas">${destinos.filter((d) => d.d).sort((a, b) => (a.r === 1) - (b.r === 1)).map((d) => html`<path class="${activa(d.r)}" data-region="${d.r}" d="${d.d}"/>`)}</g>
<g class="puntos">${[...destinos].sort((a, b) => (a.r === 1) - (b.r === 1)).map((d) => html`<circle class="${activa(d.r)}" data-region="${d.r}" cx="${d.x}" cy="${d.y}" r="5"/>`)}</g>
<g class="rotulos">${destinos.map(rotulo)}</g>
<circle cx="555.3" cy="549.3" r="9" fill="#fff" stroke="#0B4F4A" stroke-width="3"/><text class="origen" x="570" y="545">La Plata</text>
</svg>`;

const agencia = (t) => html`<section class="agencia" aria-labelledby="t-agencia">
<div class="marco" data-demo="mapa">
<div class="agencia-texto">
<h2 id="t-agencia">${t.titulo}</h2>
<p>${t.texto}</p>
<div class="regiones" role="group" aria-label="Regiones del mapa">
${REGIONES.map(([r, nombre]) => html`<button type="button" data-region="${r}" data-salidas="${salidas(r)}" aria-pressed="${r === 1 ? 'true' : 'false'}">${nombre}</button>`)}
</div>
<p class="salidas" aria-live="polite">${salidas(1)}</p>
<div class="acciones"><a class="boton blanco" href="/agencia">Por qué le sirve al negocio</a><a class="enlace" href="https://infoagencialp.com">Abrir el sitio real</a></div>
<p class="credito">Recorridos: © colaboradores de OpenStreetMap.</p>
</div>
<div class="agencia-mapa">${mapa}</div>
</div>
</section>`;

const simple = (t) => html`<section class="simple marco"><h2>${t.titulo}</h2><p class="bajada">${t.texto}</p></section>`;
const SECCIONES = { sitia, caja, agencia };

/* ---------- Método y experiencia ---------- */
const ETAPAS = [
  ['Entender el problema', 'Veo cómo trabajan hoy, con qué planillas y dónde se pierde tiempo o plata.', 'el alcance y el presupuesto por escrito.'],
  ['Aprobar las pantallas', 'Diseño el sistema completo y lo ajustamos con quienes lo van a usar.', 'pantallas para tocar, antes de que empiece a programar.'],
  ['Construir por etapas', 'Empiezo por lo que más tiempo te ahorra. Cada cambio pasa por pruebas antes de publicarse.', 'una parte que ya se puede usar en cada entrega.'],
  ['Ponerlo en marcha', 'Paso los datos que ya tenés, creo los usuarios y acompaño los primeros días.', 'el sistema publicado, con copias de seguridad.'],
  ['Mantenerlo al día', 'Corrijo, actualizo y agrego lo que pide el uso real.', 'trato directo conmigo, que soy quien lo hizo.'],
];
const boceto = html`<svg role="img" aria-label="Boceto en lápiz de una pantalla con mapa y horarios" viewBox="0 0 400 331"><g fill="none" stroke="#5B6770" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 13L387 11L389 318L12 320Z"/><path d="M212 12L214 319"/><path d="M96 40C92 80 108 110 104 150S96 230 126 306"/><circle cx="96" cy="38" r="7"/><circle cx="127" cy="304" r="7"/><path d="M160 14C176 60 150 90 172 130S196 200 178 240 150 296 146 318"/><path d="M232 40L330 38M232 46L312 45"/><path d="M232 72L280 71L281 92L231 93ZM292 71L340 72L339 93L291 92ZM232 104L280 103L281 124L231 125Z"/><path d="M232 152L360 150M232 168L340 169M232 184L352 183"/><path d="M231 224L330 222L331 250L232 252ZM342 223L376 222L377 250L341 251Z"/></g><text x="246" y="243" font-size="15" fill="#5B6770">Consultar</text></svg>`;

const metodo = html`<section id="metodo" class="metodo" aria-labelledby="t-metodo">
<div class="marco">
<div class="encabezado"><h2 id="t-metodo">Sabés qué vas a recibir antes de que lo programe</h2><p>Trabajamos por etapas cortas. Al final de cada una tenés algo concreto en la mano y decidís si seguimos.</p></div>
<div class="tres">
<figure>${boceto}<figcaption><strong>Boceto.</strong> Ordenamos la idea.</figcaption></figure>
<figure>${img('ficha.webp', 'La misma pantalla en gris, como maqueta para aprobar', 1000, 828, { clase: 'en-gris' })}<figcaption><strong>Pantalla para aprobar.</strong> La probás y pedís cambios.</figcaption></figure>
<figure>${img('ficha.webp', 'La pantalla funcionando: recorrido de La Plata a Mar del Plata, horarios y botón de WhatsApp', 1000, 828, { clase: 'en-vivo' })}<figcaption><strong>Funcionando.</strong> Con tus datos y en tu dirección web.</figcaption></figure>
</div>
<ol class="etapas">${ETAPAS.map(([nombre, que, recibe], i) => html`<li><strong>${i + 1}. ${nombre}</strong><span>${que}</span><span><b>Recibís</b> ${recibe}</span></li>`)}</ol>
</div>
</section>`;

const experiencia = html`<section id="experiencia" class="experiencia" aria-labelledby="t-experiencia">
<div class="marco">
<h2 id="t-experiencia">Experiencia</h2>
<article>
<div class="puesto"><h3>Honorable Tribunal de Cuentas de la Provincia de Buenos Aires</h3><span>Desarrollador web</span><small>Marzo de 2025 a hoy</small></div>
<div class="tareas">
<p class="destacado">Desarrollo y modernizo los sistemas internos con los que trabaja un organismo de control público.</p>
<dl>
<div><dt>Migración de sistemas</dt><dd>Paso de sistemas en uso a tecnología actual, cuidando los datos y el trabajo diario de las áreas.</dd></div>
<div><dt>Sistemas de gestión</dt><dd>Módulos a medida para ordenar procesos internos, con permisos según el rol de cada usuario.</dd></div>
<div><dt>Auditorías</dt><dd>Herramientas para registrar y seguir el trabajo de auditoría.</dd></div>
<div><dt>Expedientes</dt><dd>Gestión de expedientes y documentos electrónicos, con el recorrido de cada actuación.</dd></div>
</dl>
<small>PHP, Symfony, Doctrine, MySQL, JavaScript. Por confidencialidad no muestro pantallas.</small>
</div>
</article>
<article>
<div class="puesto"><h3>Sistemas propios y para clientes</h3><span>Desarrollo independiente</span></div>
<p class="tareas">SITIA, la plataforma para clases en vivo que hacemos en equipo. LocalSys, el sistema de caja, turnos y pagos de una agencia de pasajes, y su sitio de destinos, en producción desde enero de 2026. Me ocupo desde las pantallas hasta el servidor.</p>
</article>
<article>
<div class="puesto"><h3>JRC SoftCoding Solutions</h3><span>Desarrollador full stack, Valencia (remoto)</span><small>2024 a 2025</small></div>
<p class="tareas">Aplicaciones web y móviles con Angular e Ionic, y las API que las alimentan. Entré como pasante de frontend y pasé a desarrollador full stack.</p>
</article>
<p class="estudios">Ingeniería en Sistemas de Información, UTN La Plata, en curso.</p>
</div>
</section>`;

export function inicio({ config, trabajos }) {
  const visibles = trabajos.filter((t) => t.visible);
  const conSitia = visibles.some((t) => t.clave === 'sitia');
  return pagina({
    config, ruta: '/', clase: 'p-inicio',
    titulo: 'Francisco Montiron, software a medida en La Plata',
    descripcion: 'Desarrollo sistemas a medida para empresas, comercios e instituciones: los diseño, los programo, los publico y los sigo cuando ya están en uso.',
    datos: {
      '@context': 'https://schema.org', '@type': 'Person', name: 'Francisco Montiron', jobTitle: 'Desarrollador de software', url: config.urlSitio,
      address: { '@type': 'PostalAddress', addressLocality: 'La Plata', addressRegion: 'Buenos Aires', addressCountry: 'AR' }, sameAs: [GITHUB, LINKEDIN],
    },
    cuerpo: html`<header class="portada">
<div class="marco">
${cabecera([...(conSitia ? [['SITIA', '/sitia']] : []), ['Soluciones', '#soluciones'], ['Cómo trabajo', '#metodo'], ['Experiencia', '#experiencia'], ['Contacto', '/contacto']])}
<div class="portada-cuerpo" id="contenido">
<div class="portada-texto">
<h1>Hago sistemas que la gente usa todos los días</h1>
<p>Desarrollo software a medida desde La Plata para empresas, comercios e instituciones. Lo diseño, lo programo, lo publico y lo sigo cuando ya está en uso.</p>
<div class="acciones"><a class="boton" href="/contacto">Contame qué necesitás</a><a class="enlace" href="#soluciones">Ver soluciones</a></div>
</div>
<div class="escena" aria-hidden="true"><div class="escena-plano">
${img('agencia.webp', '', 1320, 825, { clase: 'capa-a', diferida: false })}
${img('sitia-vivo.webp', '', 1120, 700, { clase: 'capa-b', diferida: false })}
${img('sitia-celular.webp', '', 400, 870, { clase: 'capa-c', diferida: false })}
</div></div>
</div>
</div>
</header>
<main>
<div id="soluciones">${visibles.map((t) => (SECCIONES[t.clave] ?? simple)(t))}</div>
${metodo}
${experiencia}
</main>
${cierre('¿Qué te está haciendo perder tiempo?', 'Contame qué necesitás')}`,
  });
}
