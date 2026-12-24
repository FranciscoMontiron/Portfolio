FROM node:24-alpine AS dependencias
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --omit=dev

FROM node:24-alpine
RUN apk add --no-cache su-exec
ENV NODE_ENV=production DATOS=/app/datos
WORKDIR /app
COPY --from=dependencias /app/node_modules ./node_modules
COPY package.json entrada.sh ./
COPY src ./src
COPY publico ./publico
RUN chmod +x entrada.sh
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:3001/salud || exit 1
ENTRYPOINT ["./entrada.sh"]
CMD ["node", "src/servidor.js"]
