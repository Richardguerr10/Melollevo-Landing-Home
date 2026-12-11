# Landing de Me lo llevo: build estático con Vite servido por nginx sin root.
FROM node:22-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .

# Mismas variables que el front principal (ver .env.example).
ARG VITE_API_URL=/api
ARG VITE_MAIN_APP_URL=
ARG VITE_USE_CENTRIFUGO=true
ARG VITE_CENTRIFUGO_URL=
ARG VITE_WHATSAPP_NUMBER=573212468325
ARG VITE_PUBLIC_URL=/home/
ENV VITE_API_URL=$VITE_API_URL \
    VITE_MAIN_APP_URL=$VITE_MAIN_APP_URL \
    VITE_USE_CENTRIFUGO=$VITE_USE_CENTRIFUGO \
    VITE_CENTRIFUGO_URL=$VITE_CENTRIFUGO_URL \
    VITE_WHATSAPP_NUMBER=$VITE_WHATSAPP_NUMBER \
    VITE_PUBLIC_URL=$VITE_PUBLIC_URL

RUN npm run build && chmod -R a+rX dist

FROM nginx:1.31-alpine3.24
RUN apk upgrade --no-cache && apk add --no-cache "curl=~8.23"
ARG APP_UID=1000
RUN adduser -D -u ${APP_UID} appuser
# Se sirve bajo /home/, la misma ruta que VITE_PUBLIC_URL.
COPY --from=builder /app/dist /usr/share/nginx/html/home
COPY nginx.conf /etc/nginx/nginx.conf
RUN chmod a+r /etc/nginx/nginx.conf && \
    chown -R ${APP_UID}:${APP_UID} /var/cache/nginx /var/log/nginx /usr/share/nginx/html /run
USER ${APP_UID}
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -fsS -o /dev/null http://127.0.0.1:8080/ || exit 1
CMD ["nginx", "-g", "daemon off;"]
