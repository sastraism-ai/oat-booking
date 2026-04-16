#!/bin/sh
set -eu

TEMPLATE="/opt/nginx-templates/http.conf.template"

if [ "${ENABLE_HTTPS:-false}" = "true" ]; then
  TEMPLATE="/opt/nginx-templates/https.conf.template"
fi

envsubst '${API_UPSTREAM} ${NGINX_SERVER_NAME} ${SSL_CERT_PATH} ${SSL_CERT_KEY_PATH}' \
  < "$TEMPLATE" \
  > /etc/nginx/conf.d/default.conf

rm -f /etc/nginx/conf.d/default.conf.default
