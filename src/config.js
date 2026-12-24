const texto = (nombre, defecto = '') => (process.env[nombre] ?? defecto).trim();

export function leerConfig() {
  const produccion = process.env.NODE_ENV === 'production';
  const clave = texto('ADMIN_PASSWORD');
  return {
    produccion,
    puerto: Number(texto('PORT', '3001')),
    urlSitio: texto('SITIO_URL', 'http://localhost:3001').replace(/\/+$/, ''),
    carpetaDatos: texto('DATOS', './datos'),
    // Con una clave corta o la de fábrica del sitio anterior, el panel queda cerrado.
    clavePanel: clave.length >= 12 && clave !== 'changeme123' ? clave : null,
    correo: {
      host: texto('SMTP_HOST'),
      puerto: Number(texto('SMTP_PORT', '465')),
      usuario: texto('SMTP_USER'),
      clave: texto('SMTP_PASS'),
      de: texto('CORREO_DE') || texto('SMTP_USER'),
      para: texto('CORREO_PARA') || texto('CONTACT_EMAIL'),
    },
  };
}
