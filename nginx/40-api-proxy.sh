#!/bin/sh
# Writes the optional /api proxy (API_UPSTREAM) before nginx starts
set -eu
out=/etc/nginx/conf.d/api-proxy.inc
if [ -n "${API_UPSTREAM:-}" ]; then
  cat > "$out" <<CONF
location ~ ^/(api/|files/signed/) {
    proxy_pass ${API_UPSTREAM};
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_read_timeout 125s;
    proxy_buffering off;
    client_max_body_size 12m;
}
CONF
  echo "40-api-proxy: /api and /files/signed -> ${API_UPSTREAM}"
else
  : > "$out"
fi
