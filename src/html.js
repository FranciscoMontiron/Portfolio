// Plantillas HTML que escapan todo por defecto. Solo lo marcado con crudo() pasa sin escapar.
class Crudo {
  constructor(texto) { this.texto = texto; }
  toString() { return this.texto; }
}

const reemplazos = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapar = (valor) => String(valor).replace(/[&<>"']/g, (c) => reemplazos[c]);
export const crudo = (texto) => new Crudo(texto);

function armar(valor) {
  if (valor === null || valor === undefined || valor === false || valor === true) return '';
  if (valor instanceof Crudo) return valor.texto;
  if (Array.isArray(valor)) return valor.map(armar).join('');
  return escapar(valor);
}

export const html = (partes, ...valores) =>
  new Crudo(partes.reduce((todo, parte, i) => todo + armar(valores[i - 1]) + parte));
