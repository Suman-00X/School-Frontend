# syntax=docker/dockerfile:1.7
# Production image of the web app: Vite build, served by unprivileged nginx on port 8080.
# NOT BUILT on the development machine (no Docker there): CI builds it and checks the
# headers and the SPA fallback (.github/workflows/ci.yml).
#
#   docker build --build-arg APP_VERSION=$(git rev-parse --short HEAD) -t school-frontend .
#   docker run -p 8080:8080 school-frontend                                  # behind a proxy that routes /api
#   docker run -p 8080:8080 -e API_UPSTREAM=http://api:3000 school-frontend  # proxies /api itself
#
# Runtime settings (environment): API_UPSTREAM (optional /api proxy), CSP_IMG_EXTRA and
# CSP_CONNECT_EXTRA (extra origins for the Content-Security-Policy, e.g. the S3 bucket that
# serves uploaded images: https://my-bucket.s3.ap-south-1.amazonaws.com). See README.md.

ARG NODE_IMAGE=node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530
ARG NGINX_IMAGE=nginxinc/nginx-unprivileged:1.30.6-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03

FROM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts
COPY . .
# The API's path on the same origin (the proxy routes it); an absolute URL for another origin
ARG VITE_API_BASE=/api/v1
ARG APP_VERSION=dev
ENV VITE_API_BASE=${VITE_API_BASE}
RUN npx tsc -b \
 && npx vite build \
 && printf '{"version":"%s","builtAt":"%s"}\n' "${APP_VERSION}" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > dist/version.json \
 && sed -i "s|</head>|  <meta name=\"app-version\" content=\"${APP_VERSION}\" />\n  </head>|" dist/index.html

FROM ${NGINX_IMAGE} AS web
ARG APP_VERSION=dev
LABEL org.opencontainers.image.title="school-frontend" \
      org.opencontainers.image.source="https://github.com/Suman-00X/School-Frontend" \
      org.opencontainers.image.revision="${APP_VERSION}" \
      org.opencontainers.image.version="${APP_VERSION}"
# envsubst fills only these variables in the templates (nginx's own $variables stay as they are)
ENV NGINX_ENVSUBST_FILTER="^(CSP_IMG_EXTRA|CSP_CONNECT_EXTRA)$" \
    CSP_IMG_EXTRA="" \
    CSP_CONNECT_EXTRA="" \
    API_UPSTREAM=""
COPY nginx/default.conf.template nginx/security-headers.inc.template /etc/nginx/templates/
COPY --chmod=0755 nginx/40-api-proxy.sh /docker-entrypoint.d/40-api-proxy.sh
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO /dev/null http://127.0.0.1:8080/healthz || exit 1
