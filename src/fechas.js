const ZONA = 'America/Argentina/Buenos_Aires';
const DIA_MS = 86_400_000;
const fmtDia = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' });
const fmtHora = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const fmtCorta = new Intl.DateTimeFormat('es-AR', { timeZone: ZONA, day: 'numeric', month: 'short' });

/** Día calendario en Argentina, como AAAA-MM-DD. */
export const dia = (ms) => fmtDia.format(ms);
export const hora = (ms) => fmtHora.format(ms);
/** Suma días a una fecha AAAA-MM-DD. */
export const sumarDias = (fecha, n) => new Date(Date.parse(fecha + 'T00:00:00Z') + n * DIA_MS).toISOString().slice(0, 10);
export const diasEntre = (desde, hasta) => Math.round((Date.parse(hasta) - Date.parse(desde)) / DIA_MS);

export function cuando(ms, ahora, conHora = true) {
  const atras = diasEntre(dia(ms), dia(ahora));
  const nombre = atras === 0 ? 'Hoy' : atras === 1 ? 'Ayer' : fmtCorta.format(ms).replace('.', '').replace(' de ', ' ');
  return conHora ? `${nombre}, ${hora(ms)}` : nombre;
}

export function duracion(ms) {
  const min = Math.round(ms / 60_000);
  if (min < 60) return `${min} min`;
  if (min < 48 * 60) return `${Math.round(min / 60)} h`;
  return `${Math.round(min / 1440)} días`;
}
