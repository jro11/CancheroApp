#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: node is required to prepare a worktree." >&2
  exit 1
fi

if [ ! -f .env ]; then
  if [ ! -f .env.example ]; then
    echo "Error: .env.example not found in $ROOT_DIR" >&2
    exit 1
  fi

  PORTS="$(node -e '
    const net = require("node:net");
    function getPort() {
      return new Promise((resolve, reject) => {
        const srv = net.createServer();
        srv.unref();
        srv.on("error", reject);
        srv.listen(0, "127.0.0.1", () => {
          const { port } = srv.address();
          srv.close(() => resolve(port));
        });
      });
    }
    (async () => {
      const seen = new Set();
      while (seen.size < 6) {
        seen.add(await getPort());
      }
      console.log([...seen].join(" "));
    })();
  ')"

  read -r POSTGRES_PORT MAILPIT_SMTP_PORT MAILPIT_UI_PORT BACKEND_PORT FRONTEND_PORT MOCK_API_PORT <<< "$PORTS"

  cp .env.example .env
  node -e '
    const fs = require("node:fs");
    const [pg, smtp, mailUi, backend, frontend, mock] = process.argv.slice(1);
    let content = fs.readFileSync(".env", "utf8");
    const replacements = {
      APP_BASE_URL: `http://localhost:${frontend}`,
      POSTGRES_PORT: pg,
      SPRING_DATASOURCE_URL: `jdbc:postgresql://localhost:${pg}/courtbooking`,
      MAILPIT_SMTP_PORT: smtp,
      MAILPIT_UI_PORT: mailUi,
      SPRING_MAIL_PORT: smtp,
      BACKEND_PORT: backend,
      FRONTEND_PORT: frontend,
      MOCK_API_PORT: mock,
    };
    for (const [key, value] of Object.entries(replacements)) {
      content = content.replace(new RegExp(`^${key}=.*$`, "m"), `${key}=${value}`);
    }
    // One Compose project per worktree, on top of the "name" in compose.yml.
    const project = `doblepared-${require("node:path").basename(process.cwd())}`
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "-");
    content = `${content.trimEnd()}\n\nCOMPOSE_PROJECT_NAME=${project}\n`;
    fs.writeFileSync(".env", content, "utf8");
  ' "$POSTGRES_PORT" "$MAILPIT_SMTP_PORT" "$MAILPIT_UI_PORT" "$BACKEND_PORT" "$FRONTEND_PORT" "$MOCK_API_PORT"

  echo "Created .env with free ports:"
  echo "  POSTGRES_PORT=$POSTGRES_PORT"
  echo "  MAILPIT_SMTP_PORT=$MAILPIT_SMTP_PORT (UI: $MAILPIT_UI_PORT)"
  echo "  BACKEND_PORT=$BACKEND_PORT"
  echo "  FRONTEND_PORT=$FRONTEND_PORT"
  echo "  MOCK_API_PORT=$MOCK_API_PORT"
else
  echo "Keeping existing .env"
fi

echo "Installing frontend dependencies and generating API client..."
(
  cd "$ROOT_DIR/frontend"
  npm ci
  npm run api:generate
)

echo "Generating backend OpenAPI sources..."
(
  cd "$ROOT_DIR/backend"
  ./mvnw generate-sources -B
)

echo "Worktree setup complete."
