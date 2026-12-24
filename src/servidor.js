import { crearApp } from './app.js';
import { leerConfig } from './config.js';
import { abrirBase } from './db.js';
import { crearRespaldo } from './respaldo.js';

const config = leerConfig();
const db = abrirBase(config.carpetaDatos);
const { app, correo } = crearApp({ db, config });
const respaldar = crearRespaldo(db, config.carpetaDatos);

if (!config.clavePanel) console.warn('Panel cerrado: definí ADMIN_PASSWORD con 12 caracteres o más.');
if (!correo.listo) console.warn('Correo sin configurar: las consultas se guardan y los avisos quedan en espera.');

const tareas = () => {
  correo.procesar();
  respaldar().catch((e) => console.error('No se pudo hacer la copia de seguridad:', e));
};
tareas();
const reloj = setInterval(tareas, 30_000);

const servidor = app.listen(config.puerto, (error) => {
  if (error) throw error;
  console.log(`Portfolio en el puerto ${config.puerto}`);
});

for (const senal of ['SIGTERM', 'SIGINT']) {
  process.once(senal, () => {
    clearInterval(reloj);
    servidor.close(() => { db.close(); process.exit(0); });
    servidor.closeIdleConnections();
    setTimeout(() => process.exit(0), 8000).unref();
  });
}
