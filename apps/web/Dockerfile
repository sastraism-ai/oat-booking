FROM node:20-slim AS builder

WORKDIR /app

COPY package*.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json

RUN npm ci

COPY packages/shared packages/shared
COPY apps/web apps/web

ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}

RUN npm --workspace packages/shared run build \
  && npm --workspace apps/web run build

FROM nginx:1.27-alpine AS runtime

ENV API_UPSTREAM=http://api:5002
ENV NGINX_SERVER_NAME=_
ENV ENABLE_HTTPS=false
ENV SSL_CERT_PATH=/etc/nginx/certs/fullchain.pem
ENV SSL_CERT_KEY_PATH=/etc/nginx/certs/privkey.pem

COPY apps/web/nginx/http.conf.template /opt/nginx-templates/http.conf.template
COPY apps/web/nginx/https.conf.template /opt/nginx-templates/https.conf.template
COPY apps/web/nginx/40-render-config.sh /docker-entrypoint.d/40-render-config.sh
RUN chmod +x /docker-entrypoint.d/40-render-config.sh

COPY --from=builder /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80 443
