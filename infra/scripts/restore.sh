#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INFRA_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

ENV_FILE=""
COMPOSE_FILE="$INFRA_DIR/compose.prod.yml"
STATE_DIR=""
BACKUP_FILE=""
CLEAN_FIRST="false"

usage() {
  cat <<'EOF'
Usage: restore.sh --env-file <path> --backup-file <path> [--compose-file <path>] [--state-dir <path>] [--clean]

Decrypts an encrypted backup created by backup.sh and restores it into the PostgreSQL
container of the target Compose project.
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --env-file) ENV_FILE="$2"; shift 2 ;;
    --compose-file) COMPOSE_FILE="$2"; shift 2 ;;
    --state-dir) STATE_DIR="$2"; shift 2 ;;
    --backup-file) BACKUP_FILE="$2"; shift 2 ;;
    --clean) CLEAN_FIRST="true"; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown argument: $1" >&2; usage >&2; exit 2 ;;
  esac
done

if [ -z "$ENV_FILE" ] || [ ! -f "$ENV_FILE" ]; then
  echo "Error: --env-file is required and must exist." >&2
  exit 2
fi
if [ -z "$BACKUP_FILE" ] || [ ! -s "$BACKUP_FILE" ]; then
  echo "Error: --backup-file is required and must be a non-empty file." >&2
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

if [ -z "${POSTGRES_DB:-}" ] || [ -z "${POSTGRES_USER:-}" ]; then
  echo "Error: POSTGRES_DB and POSTGRES_USER must be set in $ENV_FILE." >&2
  exit 1
fi
if [ -z "${BACKUP_ENCRYPTION_PASSPHRASE:-}" ]; then
  echo "Error: BACKUP_ENCRYPTION_PASSPHRASE must be set in $ENV_FILE." >&2
  exit 1
fi

TMP_DUMP="$(mktemp)"
cleanup() {
  rm -f "$TMP_DUMP"
}
trap cleanup EXIT
chmod 600 "$TMP_DUMP"

if ! openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 -pass env:BACKUP_ENCRYPTION_PASSPHRASE -in "$BACKUP_FILE" -out "$TMP_DUMP"; then
  echo "Error: failed to decrypt backup file." >&2
  exit 1
fi

if [ ! -s "$TMP_DUMP" ]; then
  echo "Error: decrypted backup is empty." >&2
  exit 1
fi

COMPOSE_WRAPPER_ARGS=(--env-file "$ENV_FILE" --compose-file "$COMPOSE_FILE" --allow-undeployed)
if [ -n "$STATE_DIR" ]; then
  COMPOSE_WRAPPER_ARGS+=(--state-dir "$STATE_DIR")
fi

PG_CID="$("$SCRIPT_DIR/compose.sh" "${COMPOSE_WRAPPER_ARGS[@]}" -- ps -q postgres)"
if [ -z "$PG_CID" ]; then
  echo "Error: postgres container is not running for project $COMPOSE_PROJECT_NAME." >&2
  exit 1
fi

PG_RESTORE_FLAGS=(--no-owner --no-acl --single-transaction --exit-on-error)
if [ "$CLEAN_FIRST" = "true" ]; then
  PG_RESTORE_FLAGS+=(--clean --if-exists)
fi

"$SCRIPT_DIR/compose.sh" "${COMPOSE_WRAPPER_ARGS[@]}" -- \
  exec -T postgres \
  pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" "${PG_RESTORE_FLAGS[@]}" < "$TMP_DUMP"

echo "Restore completed into database ${POSTGRES_DB} (project ${COMPOSE_PROJECT_NAME})."
