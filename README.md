# Portfolio de Francisco Montiron

Sitio con servidor propio: páginas, formulario de contacto con avisos por mail, conteo de visitas y panel privado.
Node 24, Express y SQLite, sin compilación. Está publicado en https://franciscomontiron.cloud.

## Trabajar en la compu

Solo hace falta Docker.

```sh
docker compose -f docker-compose.dev.yml up
```

- Sitio: http://localhost:3001
- Panel: http://localhost:3001/panel, con la clave `solo-para-desarrollo`
- Mails de prueba: http://localhost:8027 (no salen a ningún lado). Si hay un `.env` con los datos del correo, los mails salen de verdad.

Pruebas, con lo anterior levantado:

```sh
docker compose -f docker-compose.dev.yml exec portfolio npm test
```

Para borrar los datos de desarrollo: `docker compose -f docker-compose.dev.yml down -v`.

## Dónde está cada cosa

| Carpeta | Contenido |
| --- | --- |
| `src/vistas` | Las páginas y el panel |
| `src/correo.js` | Cola de mails, con reintentos |
| `src/visitas.js` | Conteo de visitas y resumen del panel |
| `src/db.js` | Tablas, datos iniciales e importación del sitio anterior |
| `publico` | Estilos, imágenes, tipografía y JavaScript del navegador |

El título, el texto, el orden y la visibilidad de cada trabajo se cambian desde el panel. El resto de los textos está en `src/vistas`.

## Publicar

En el servidor, dentro de la misma carpeta que usaba el sitio anterior, para que Docker encuentre el mismo volumen de datos:

1. Copiar `.env.example` como `.env` y completarlo. `ADMIN_PASSWORD` necesita 12 caracteres o más; con menos, el panel queda cerrado.
2. `docker compose up -d --build`
3. `docker compose logs portfolio`. La primera vez informa cuántos mensajes importó del sitio anterior.
4. Entrar a `/panel` y usar "Mandarme un mail de prueba".

Sin los datos de correo el sitio funciona igual: guarda las consultas y manda los avisos cuando se configure.

La base del sitio anterior (`portfolio.db`) no se modifica. Para volver atrás, publicar de nuevo la versión anterior de git.

## Copias de seguridad

Se hace una por día en `respaldos`, dentro del volumen, y se guardan las últimas 14. Están en el mismo servidor: conviene bajar una cada tanto.

```sh
docker compose cp portfolio:/app/datos/respaldos ./respaldos
```

Para restaurar una (reemplazar la fecha):

```sh
docker compose stop portfolio
docker compose run --rm portfolio sh -c 'cd /app/datos && cp respaldos/sitio-AAAA-MM-DD.db sitio.db && rm -f sitio.db-wal sitio.db-shm'
docker compose up -d
```
