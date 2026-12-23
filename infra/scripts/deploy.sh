#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INFRA_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

ENV_FILE=""
COMPOSE_FILE="$INFRA_DIR/compose.prod.yml"
BACKEND_IMAGE_ARG=""
CADDY_IMAGE_ARG=""
STATE_DIR=""
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-90}"
SMOKE_URL=""
PULL_IMAGES="${DEPLOY_PULL:-false}"

usage() {
  cat <<'EOF'
Usage: deploy.sh --env-file <path> --backend-image <ref> --caddy-image <ref> [options]

Options:
  --compose-file <path>    Path to compose file (default: infra/compose.prod.yml)
  --state-dir <path>       Directory to store current/previous release refs
  --health-timeout <sec>   Seconds to wait for health + smoke check (default: 90)
  --smoke-url <url>        Base URL for smoke check (default: https://127.0.0.1:<HTTPS_PORT>)
  --pull                   Pull images before starting containers
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --env-file) ENV_FILE="$2"; shift 2 ;;
    --compose-file) COMPOSE_FILE="$2"; shift 2 ;;
    --backend-image) BACKEND_IMAGE_ARG="$2"; shift 2 ;;
    --caddy-image) CADDY_IMAGE_ARG="$2"; shift 2 ;;
    --state-dir) STATE_DIR="$2"; shift 2 ;;
    --health-timeout) HEALTH_TIMEOUT="$2"; shift 2 ;;
    --smoke-url) SMOKE_URL="$2"; shift 2 ;;
    --pull) PULL_IMAGES="true"; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown argument: $1" >&2; usage >&2; exit 2 ;;
  esac
done

if [ -z "$ENV_FILE" ] || [ ! -f "$ENV_FILE" ]; then
  echo "Error: --env-file is required and must exist." >&2
  exit 2
fi
if [ -z "$BACKEND_IMAGE_ARG" ] || [ -z "$CADDY_IMAGE_ARG" ]; then
  echo "Error: --backend-image and --caddy-image are required." >&2
  exit 2
fi

load_env_file() {
  local file="$1"
  local line key value
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%$'\r'}"
    case "$line" in
      ""|\#*) continue ;;
    esac
    if [[ "$line" != *=* ]]; then
      continue
    fi
    key="${line%%=*}"
    value="${line#*=}"
    if [[ "$value" == \"*\" && "$value" == *\" && ${#value} -ge 2 ]]; then
      value="${value:1:${#value}-2}"
    elif [[ "$value" == \'*\' && "$value" == *\' && ${#value} -ge 2 ]]; then
      value="${value:1:${#value}-2}"
    fi
    export "$key=$value"
  done < "$file"
}

load_env_file "$ENV_FILE"

DEPLOY_ENV="${DEPLOY_ENV:-prod}"
COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-doblepared-$DEPLOY_ENV}"
HTTPS_PORT="${HTTPS_PORT:-443}"
APP_DOMAIN="${APP_DOMAIN:-localhost}"

if [ -z "$STATE_DIR" ]; then
  STATE_DIR="$(cd "$(dirname "$ENV_FILE")" && pwd)/.deploy-state-$COMPOSE_PROJECT_NAME"
fi
mkdir -p "$STATE_DIR"

# Validate Spring profile and payment provider rules before touching running containers.
PROFILES="${SPRING_PROFILES_ACTIVE:-}"
if ! printf '%s' "$PROFILES" | grep -Eq '(^|,)prod(,|$)'; then
  echo "Error: SPRING_PROFILES_ACTIVE must include 'prod' (got '${PROFILES:-<empty>}'). Refusing to deploy." >&2
  exit 1
fi

if [ "$DEPLOY_ENV" = "prod" ]; then
  if [ "${APP_PAYMENTS_PROVIDER:-}" = "fake" ]; then
    echo "Error: APP_PAYMENTS_PROVIDER=fake is refused in prod. Refusing to deploy." >&2
    exit 1
  fi
  if [ "${APP_DEMO_ENABLED:-false}" = "true" ]; then
    echo "Error: APP_DEMO_ENABLED=true is refused in prod. Refusing to deploy." >&2
    exit 1
  fi
fi

if [ -z "$SMOKE_URL" ]; then
  SMOKE_URL="https://${APP_DOMAIN}:${HTTPS_PORT}"
fi

smoke_curl() {
  curl -ksS --max-time 5 --resolve "${APP_DOMAIN}:${HTTPS_PORT}:127.0.0.1" "$@"
}

CURRENT_STATE_FILE="$STATE_DIR/current.env"
PREVIOUS_STATE_FILE="$STATE_DIR/previous.env"

PREV_BACKEND_IMAGE=""
PREV_CADDY_IMAGE=""
if [ -f "$CURRENT_STATE_FILE" ]; then
  # shellcheck disable=SC1090
  source "$CURRENT_STATE_FILE"
  PREV_BACKEND_IMAGE="${DEPLOYED_BACKEND_IMAGE:-}"
  PREV_CADDY_IMAGE="${DEPLOYED_CADDY_IMAGE:-}"
fi

compose_cmd() {
  local backend_img="$1"
  local caddy_img="$2"
  shift 2
  BACKEND_IMAGE="$backend_img" \
  CADDY_IMAGE="$caddy_img" \
  docker compose \
    --project-name "$COMPOSE_PROJECT_NAME" \
    --env-file "$ENV_FILE" \
    -f "$COMPOSE_FILE" \
    "$@"
}

wait_for_stack() {
  local backend_img="$1"
  local caddy_img="$2"
  local timeout="$3"
  local deadline=$((SECONDS + timeout))

  while [ "$SECONDS" -lt "$deadline" ]; do
    local backend_cid caddy_cid backend_status backend_health backend_restarts caddy_status
    backend_cid="$(compose_cmd "$backend_img" "$caddy_img" ps -q backend 2>/dev/null || true)"
    caddy_cid="$(compose_cmd "$backend_img" "$caddy_img" ps -q caddy 2>/dev/null || true)"

    if [ -n "$backend_cid" ]; then
      backend_status="$(docker inspect -f '{{.State.Status}}' "$backend_cid" 2>/dev/null || echo "unknown")"
      backend_health="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$backend_cid" 2>/dev/null || echo "unknown")"
      backend_restarts="$(docker inspect -f '{{.RestartCount}}' "$backend_cid" 2>/dev/null || echo "0")"

      if [ "$backend_status" = "exited" ] || [ "$backend_status" = "dead" ] || [ "$backend_restarts" -ge 1 ]; then
        echo "Backend container failed to stay running (status=$backend_status, restarts=$backend_restarts)." >&2
        return 1
      fi
      if [ "$backend_health" = "unhealthy" ]; then
        echo "Backend container reported unhealthy." >&2
        return 1
      fi
    else
      backend_health="missing"
    fi

    if [ -n "$caddy_cid" ]; then
      caddy_status="$(docker inspect -f '{{.State.Status}}' "$caddy_cid" 2>/dev/null || echo "unknown")"
      if [ "$caddy_status" = "exited" ] || [ "$caddy_status" = "dead" ]; then
        echo "Caddy container exited unexpectedly (status=$caddy_status)." >&2
        return 1
      fi
    fi

    if [ "$backend_health" = "healthy" ] && [ -n "$caddy_cid" ]; then
      local readiness_body clubs_code root_body
      readiness_body="$(smoke_curl "${SMOKE_URL}/actuator/health/readiness" 2>/dev/null || true)"
      if printf '%s' "$readiness_body" | grep -q '"status":"UP"'; then
        clubs_code="$(smoke_curl -o /dev/null -w '%{http_code}' "${SMOKE_URL}/api/v1/clubs" 2>/dev/null || echo "000")"
        root_body="$(smoke_curl "${SMOKE_URL}/" 2>/dev/null || true)"
        if [ "$clubs_code" = "200" ] && printf '%s' "$root_body" | grep -q '<app-root>'; then
          return 0
        fi
      fi
    fi

    sleep 2
  done

  echo "Timed out after ${timeout}s waiting for healthy stack and smoke checks." >&2
  return 1
}

echo "Deploying environment=${DEPLOY_ENV} project=${COMPOSE_PROJECT_NAME}"
echo "  backend=${BACKEND_IMAGE_ARG}"
echo "  caddy=${CADDY_IMAGE_ARG}"

if [ "$PULL_IMAGES" = "true" ]; then
  compose_cmd "$BACKEND_IMAGE_ARG" "$CADDY_IMAGE_ARG" pull backend caddy
fi

UP_FAILED="false"
if ! compose_cmd "$BACKEND_IMAGE_ARG" "$CADDY_IMAGE_ARG" up -d --remove-orphans; then
  UP_FAILED="true"
fi

if [ "$UP_FAILED" = "false" ] && wait_for_stack "$BACKEND_IMAGE_ARG" "$CADDY_IMAGE_ARG" "$HEALTH_TIMEOUT"; then
  if [ -n "$PREV_BACKEND_IMAGE" ] && [ -n "$PREV_CADDY_IMAGE" ] && \
     { [ "$PREV_BACKEND_IMAGE" != "$BACKEND_IMAGE_ARG" ] || [ "$PREV_CADDY_IMAGE" != "$CADDY_IMAGE_ARG" ]; }; then
    cat > "$PREVIOUS_STATE_FILE" <<EOF
DEPLOYED_BACKEND_IMAGE=${PREV_BACKEND_IMAGE}
DEPLOYED_CADDY_IMAGE=${PREV_CADDY_IMAGE}
EOF
  fi
  cat > "$CURRENT_STATE_FILE" <<EOF
DEPLOYED_BACKEND_IMAGE=${BACKEND_IMAGE_ARG}
DEPLOYED_CADDY_IMAGE=${CADDY_IMAGE_ARG}
EOF
  echo "Deployment succeeded and passed health + smoke checks."
  exit 0
fi

echo "Deployment failed. Recent backend logs:" >&2
compose_cmd "$BACKEND_IMAGE_ARG" "$CADDY_IMAGE_ARG" logs --tail=30 backend >&2 || true

if [ -n "$PREV_BACKEND_IMAGE" ] && [ -n "$PREV_CADDY_IMAGE" ]; then
  echo "Rolling back automatically to previous images:" >&2
  echo "  backend=${PREV_BACKEND_IMAGE}" >&2
  echo "  caddy=${PREV_CADDY_IMAGE}" >&2
  if "$SCRIPT_DIR/rollback.sh" \
      --env-file "$ENV_FILE" \
      --compose-file "$COMPOSE_FILE" \
      --state-dir "$STATE_DIR" \
      --backend-image "$PREV_BACKEND_IMAGE" \
      --caddy-image "$PREV_CADDY_IMAGE" \
      --health-timeout "$HEALTH_TIMEOUT" \
      --smoke-url "$SMOKE_URL"; then
    echo "Automatic rollback succeeded; previous version is serving again." >&2
  else
    echo "CRITICAL: automatic rollback also failed." >&2
  fi
else
  echo "No previous release recorded; cannot roll back automatically." >&2
fi

exit 1
