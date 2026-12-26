#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INFRA_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

ENV_FILE=""
COMPOSE_FILE="$INFRA_DIR/compose.prod.yml"
STATE_DIR=""
OUTPUT_DIR=""

usage() {
  cat <<'EOF'
Usage: backup.sh --env-file <path> [--compose-file <path>] [--state-dir <path>] [--output-dir <path>]

Creates an encrypted PostgreSQL backup (pg_dump custom format + AES-256-CBC PBKDF2),
writes atomically (never leaving an empty or partial file on failure), optionally runs
BACKUP_OFFSITE_CMD with BACKUP_FILE set, and prunes local backups older than
BACKUP_RETENTION_DAYS (default 14).
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --env-file) ENV_FILE="$2"; shift 2 ;;
    --compose-file) COMPOSE_FILE="$2"; shift 2 ;;
    --state-dir) STATE_DIR="$2"; shift 2 ;;
    --output-dir) OUTPUT_DIR="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown argument: $1" >&2; usage >&2; exit 2 ;;
  esac
done

if [ -z "$ENV_FILE" ] || [ ! -f "$ENV_FILE" ]; then
  echo "Error: --env-file is required and must exist." >&2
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
BACKUP_DIR="${OUTPUT_DIR:-${BACKUP_DIR:-/var/backups/doblepared/$DEPLOY_ENV}}"
BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"

if [ -z "${POSTGRES_DB:-}" ] || [ -z "${POSTGRES_USER:-}" ]; then
  echo "Error: POSTGRES_DB and POSTGRES_USER must be set in $ENV_FILE." >&2
  exit 1
fi
if [ -z "${BACKUP_ENCRYPTION_PASSPHRASE:-}" ]; then
  echo "Error: BACKUP_ENCRYPTION_PASSPHRASE must be set in $ENV_FILE." >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"

TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
FINAL_FILE="${BACKUP_DIR}/${COMPOSE_PROJECT_NAME}-${TIMESTAMP}.dump.enc"
TMP_FILE="${FINAL_FILE}.tmp.$$"

cleanup() {
  rm -f "$TMP_FILE"
}
trap cleanup EXIT

umask 077

COMPOSE_WRAPPER_ARGS=(--env-file "$ENV_FILE" --compose-file "$COMPOSE_FILE" --allow-undeployed)
if [ -n "$STATE_DIR" ]; then
  COMPOSE_WRAPPER_ARGS+=(--state-dir "$STATE_DIR")
fi

# Ensure postgres service is running before dumping; do not hide Compose errors.
PG_CID="$("$SCRIPT_DIR/compose.sh" "${COMPOSE_WRAPPER_ARGS[@]}" -- ps -q postgres)"
if [ -z "$PG_CID" ]; then
  echo "Error: postgres container is not running for project $COMPOSE_PROJECT_NAME." >&2
  exit 1
fi

set +e
"$SCRIPT_DIR/compose.sh" "${COMPOSE_WRAPPER_ARGS[@]}" -- \
  exec -T postgres \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner --no-acl \
  | openssl enc -aes-256-cbc -pbkdf2 -iter 100000 -salt -pass env:BACKUP_ENCRYPTION_PASSPHRASE -out "$TMP_FILE"
PIPE_STATUSES=("${PIPESTATUS[@]}")
set -e

if [ "${PIPE_STATUSES[0]}" -ne 0 ]; then
  echo "Error: pg_dump failed with exit code ${PIPE_STATUSES[0]}." >&2
  exit 1
fi
if [ "${PIPE_STATUSES[1]}" -ne 0 ]; then
  echo "Error: openssl encryption failed with exit code ${PIPE_STATUSES[1]}." >&2
  exit 1
fi
if [ ! -s "$TMP_FILE" ]; then
  echo "Error: backup file is empty." >&2
  exit 1
fi

# Sanity-check that the encrypted output has the OpenSSL Salted__ header and is not plain SQL/PGDMP.
if ! head -c 8 "$TMP_FILE" | grep -q '^Salted__'; then
  echo "Error: encrypted backup is missing expected OpenSSL header." >&2
  exit 1
fi

mv "$TMP_FILE" "$FINAL_FILE"
chmod 600 "$FINAL_FILE"

if [ -n "${BACKUP_OFFSITE_CMD:-}" ]; then
  echo "Running offsite copy command..."
  if ! BACKUP_FILE="$FINAL_FILE" sh -c "$BACKUP_OFFSITE_CMD"; then
    echo "Error: offsite backup copy command failed." >&2
    exit 1
  fi
fi

# Prune old local backups only after a new valid backup is safely written.
find "$BACKUP_DIR" -maxdepth 1 -type f -name "${COMPOSE_PROJECT_NAME}-*.dump.enc" -mtime +"$BACKUP_RETENTION_DAYS" -delete

echo "Backup created: $FINAL_FILE"
