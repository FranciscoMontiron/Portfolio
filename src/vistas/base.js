import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { crudo, html } from '../html.js';

const publico = new URL('../../publico/', import.meta.url);
const versiones = new Map();
/** Dirección de un archivo estático con su versión, para poder guardarlo en caché para siempre. */
export function recurso(ruta) {
  if (!versiones.has(ruta)) {
    versiones.set(ruta, createHash('sha256').update(readFileSync(new URL(ruta, publico))).digest('hex').slice(0, 10));
  }
  return `/${ruta}?v=${versiones.get(ruta)}`;
}

export const GITHUB = 'https://github.com/FranciscoMontiron';
export const LINKEDIN = 'https://www.linkedin.com/in/francisco-montiron-3212b7129/';

export const img = (archivo, alt, ancho, alto, { clase, diferida = true } = {}) =>
  html`<img src="${recurso(`img/${archivo}`)}" alt="${alt}" width="${ancho}" height="${alto}"${clase ? html` class="${clase}"` : ''}${diferida ? crudo(' loading="lazy" decoding="async"') : ''}>`;

export function pagina({ titulo, descripcion, ruta, config, cuerpo, clase = '', indexar = true, datos }) {
  const url = config.urlSitio + ruta;
  return html`<!doctype html>
<html lang="es-AR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo}</title>
<meta name="description" content="${descripcion}">
${indexar ? html`<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_AR">
<meta property="og:site_name" content="Francisco Montiron">
<meta property="og:title" content="${titulo}">
<meta property="og:description" content="${descripcion}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${config.urlSitio}/img/compartir.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">` : html`<meta name="robots" content="noindex">`}
<link rel="icon" href="${recurso('icono.svg')}" type="image/svg+xml">
<link rel="preload" href="${recurso('fuentes/archivo.woff2')}" as="font" type="font/woff2" crossorigin>
<style>@font-face{font-family:Archivo;src:url("${crudo(recurso('fuentes/archivo.woff2'))}") format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap}</style>
<link rel="stylesheet" href="${recurso('sitio.css')}">
<script src="${recurso('sitio.js')}" defer></script>
${datos ? crudo(`<script type="application/ld+json">${JSON.stringify(datos).replace(/</g, '\\u003c')}</script>`) : ''}
</head>
<body class="${clase}">
<a class="saltar" href="#contenido">Ir al contenido</a>
${cuerpo}
</body>
</html>`.toString();
}

export const cabecera = (enlaces) => html`<nav class="menu" aria-label="Principal">
<a class="menu-nombre" href="/">Francisco Montiron</a>
<div class="menu-enlaces">${enlaces.map(([texto, href]) => html`<a href="${href}">${texto}</a>`)}</div>
</nav>`;

export const cierre = (titulo, boton) => html`<footer class="cierre">
<div class="marco">
<h2>${titulo}</h2>
<a class="boton" href="/contacto">${boton}</a>
<div class="cierre-pie"><span>Francisco Montiron, La Plata, Argentina</span><span><a href="${GITHUB}">GitHub</a><a href="${LINKEDIN}">LinkedIn</a></span></div>
</div>
</footer>`;
