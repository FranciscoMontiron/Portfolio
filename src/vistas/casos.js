import { html } from '../html.js';
import { cabecera, cierre, img, pagina } from './base.js';

const ENLACES = [['Soluciones', '/#soluciones'], ['Contacto', '/contacto']];

const PASOS = [
  ['Preguntar en el momento', 'El docente escribe la pregunta, elige cómo se responde y ve cómo le va a llegar al estudiante.', 'sitia-pregunta', 'Pregunta rápida en SITIA, con la vista previa del estudiante al costado', 900],
  ['Juntar ideas en una nube', 'Cada uno manda una palabra. Las que más se repiten se ven más grandes.', 'sitia-nube', 'Nube de palabras armada con las respuestas del curso', 860],
  ['Pensar juntos en la pizarra', 'El grupo ordena notas y dibuja sobre el mismo tablero, cada uno desde su equipo.', 'sitia-pizarra', 'Pizarra compartida con notas de colores en tres columnas', 900],
  ['Seguir la charla en el foro', 'Las dudas quedan escritas y la respuesta del docente les sirve a todos.', 'sitia-tema', 'Tema del foro con mensajes de estudiantes y la respuesta del docente', 900],
  ['Leer los resultados', 'Cada tipo de pregunta tiene su gráfico. Se descargan en Excel o PDF.', 'sitia-completos', 'Resultados completos de una encuesta con cuatro tipos de gráfico', 1240],
  ['Empezar otro año', 'El curso nuevo conserva encuestas y materiales, sin copiar estudiantes ni respuestas.', 'sitia-ciclo', 'Paso para preparar el curso 2027 a partir del curso 2026', 900],
];

export const paginaSitia = ({ config }) => pagina({
  config, ruta: '/sitia', clase: 'p-sitia',
  titulo: 'SITIA, la plataforma para clases en vivo',
  descripcion: 'Preguntas en vivo, materiales y conversación de cada materia en un mismo lugar. Se entra con un QR, desde el celular y sin instalar nada.',
  cuerpo: html`<header class="caso-portada amarilla">
<div class="marco">
${cabecera(ENLACES)}
<div class="caso-titulo" id="contenido">
<h1>Que participe toda la clase, no solo los que levantan la mano</h1>
<div><p>SITIA reúne las preguntas en vivo, los materiales y la conversación de cada materia. Se entra con un QR, desde el celular y sin instalar nada.</p><a class="boton" href="https://sitia.cloud">Abrir sitia.cloud</a></div>
</div>
${img('sitia-materia.webp', 'Pantalla de una materia en SITIA: la pregunta abierta, los materiales y el código para sumar estudiantes', 1280, 900, { clase: 'caso-imagen recortada', diferida: false })}
</div>
</header>
<main>
<section class="cifra"><div class="marco"><h2>Más de 600 participaciones en 14 materias</h2><p>Son datos de uso real hasta noviembre de 2026. En una misma clase, 24 estudiantes contestaron en unos dos minutos. Los materiales de las materias se descargaron 847 veces.</p></div></section>
<section class="recorrido marco">
<h2>Acompaña la materia de principio a fin</h2>
<div class="selector claro" data-demo>
<div class="selector-lista">${PASOS.map(([nombre, texto], i) => html`<button type="button" aria-pressed="${i === 0 ? 'true' : 'false'}"><strong>${nombre}</strong><span>${texto}</span></button>`)}</div>
<div class="selector-vistas">${PASOS.map(([, , archivo, alt, alto], i) => html`<div data-vista${i ? html` hidden` : ''}>${img(`${archivo}.webp`, alt, 1280, alto, { clase: 'captura' })}</div>`)}
<p class="nota">Pantallas de la versión 2027, con datos de ejemplo.</p></div>
</div>
</section>
<section class="usos"><div class="marco">
<h2>Sirve donde haya que escuchar a un grupo</h2>
<div class="filas">
<div><h3>Cursos y posgrados</h3><p>El docente sabe qué no se entendió antes del examen, y al año siguiente reutiliza lo que ya preparó.</p></div>
<div><h3>Capacitaciones en empresas</h3><p>Quien capacita comprueba en el momento qué aprendió el equipo y se lleva el resultado en Excel o PDF.</p></div>
<div><h3>Jornadas y charlas abiertas</h3><p>El público opina con un código, sin crear una cuenta. También sirve para consultar a un claustro o a un organismo.</p></div>
</div>
</div></section>
<section class="cuidado"><div class="marco">
<div><h2>Lo que no se ve también está cuidado</h2><p>Es un trabajo en equipo que empezó en octubre de 2025. Yo escribí la mayor parte del código, desde las pantallas hasta el servidor.</p><small>Angular, Symfony, MySQL, Mercure, LiveKit y Docker.</small></div>
<dl>
<div><dt>Cada uno ve lo suyo</dt><dd>Docentes, estudiantes e invitados tienen permisos distintos.</dd></div>
<div><dt>Más de 400 pruebas automáticas</dt><dd>Revisan los cambios antes de publicarlos.</dd></div>
<div><dt>Queda registro</dt><dd>Los cambios de rol, las bajas y los reinicios de encuestas quedan asentados.</dd></div>
<div><dt>Respaldo probado</dt><dd>Restauramos una copia completa y comparamos cursos, encuestas y archivos.</dd></div>
</dl>
</div></section>
<section class="proximo marco"><h2>En preparación para 2027</h2><ul>
<li><strong>Juego en vivo:</strong> preguntas con tiempo, puntos y podio.</li>
<li><strong>Clase con voz:</strong> el docente habla y pregunta desde la misma página.</li>
<li><strong>Preguntas del público:</strong> los asistentes escriben sus dudas durante la charla.</li>
</ul></section>
</main>
${cierre('¿Lo probamos con tu grupo?', 'Pedime una demostración')}`,
});

const PROBLEMAS = [
  ['Preguntan todo el día a dónde van y a qué hora sale.', 'El mapa contesta por vos,', 'también de noche y los domingos.'],
  ['El horario de la página quedó viejo y el cliente se enoja.', 'El sitio corrobora cada horario', 'con el buscador de pasajes. Si hace más de dos días que no lo confirma, lo oculta y ofrece consultar.'],
  ['Llega un “hola” por WhatsApp y hay que preguntar todo.', 'La consulta ya viene con el destino escrito.', 'El vendedor responde directo.'],
  ['Para cambiar algo hay que llamar a quien hizo la página.', 'La agencia edita sus destinos', 'desde un panel propio, sin depender de mí.'],
];

export const paginaAgencia = ({ config, conCaja }) => pagina({
  config, ruta: '/agencia', clase: 'p-agencia',
  titulo: 'Un mapa de destinos para una agencia de pasajes',
  descripcion: 'Mapa con los recorridos, horarios que se corroboran solos y consulta directa por WhatsApp para una agencia de pasajes de La Plata.',
  cuerpo: html`<header class="caso-portada verde">
<div class="marco">
${cabecera(ENLACES)}
<div class="caso-titulo" id="contenido"><h1>El pasajero encuentra su viaje sin llamar a nadie</h1><div><p>Sitio de una agencia de pasajes de La Plata: mapa con los recorridos, horarios que se corroboran solos y consulta directa por WhatsApp.</p></div></div>
${img('ficha.webp', 'Ficha de Mar del Plata: el recorrido en el mapa, los horarios de salida y el botón para consultar por WhatsApp', 1000, 828, { clase: 'caso-imagen', diferida: false })}
</div>
</header>
<main>
<section class="problemas marco"><h2>Por qué le sirve al negocio</h2><div class="filas">${PROBLEMAS.map(([antes, fuerte, resto]) => html`<div><p>${antes}</p><p class="respuesta"><strong>${fuerte}</strong> ${resto}</p></div>`)}</div></section>
<section class="otros-mapas"><div class="marco">
<figure>${img('mapa.webp', 'Mapa de Argentina con todos los destinos de la agencia marcados', 1240, 680)}<figcaption>Mapa: © colaboradores de OpenStreetMap.</figcaption></figure>
<div><h2>El mismo mapa, con lo que vendés vos</h2><ul><li>Zonas y días de reparto de una distribuidora.</li><li>Propiedades de una inmobiliaria.</li><li>Barrios donde llega un servicio técnico.</li><li>Sucursales, con horario y teléfono.</li></ul></div>
</div></section>
<section class="tambien marco"><p>La agencia también usa mi sistema para la caja, los turnos y los pagos. En producción desde enero de 2026.</p><div class="acciones">${conCaja ? html`<a class="enlace" href="/#t-caja">Ver el control de caja</a>` : ''}<a class="enlace" href="https://infoagencialp.com">Abrir el sitio real</a></div></section>
</main>
${cierre('¿Qué te preguntan todos los días?', 'Contame qué necesitás')}`,
});
