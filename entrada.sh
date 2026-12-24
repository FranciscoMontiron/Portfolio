#!/bin/sh
# El volumen viene del sitio anterior con archivos de root. Se ajusta el dueño y se sigue sin privilegios.
set -e
mkdir -p "$DATOS"
chown -R node:node "$DATOS"
exec su-exec node "$@"
