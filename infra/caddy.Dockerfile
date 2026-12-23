# syntax=docker/dockerfile:1.7

FROM --platform=$BUILDPLATFORM node:24-alpine AS frontend-build
WORKDIR /workspace

COPY docs/contracts ./docs/contracts
COPY frontend/package.json frontend/package-lock.json ./frontend/

WORKDIR /workspace/frontend
RUN npm ci

COPY frontend/ ./
RUN npm run build

FROM caddy:2-alpine AS runtime

RUN addgroup -S -g 10001 caddy \
    && adduser -S -u 10001 -G caddy caddy \
    && mkdir -p /data /config /srv /etc/caddy \
    && chown -R caddy:caddy /data /config /srv /etc/caddy

COPY --from=frontend-build --chown=caddy:caddy /workspace/frontend/dist/frontend/browser /srv
COPY --chown=caddy:caddy infra/Caddyfile /etc/caddy/Caddyfile

ENV XDG_CONFIG_HOME=/config \
    XDG_DATA_HOME=/data

USER caddy
EXPOSE 8080 8443

CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
