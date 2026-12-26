#!/usr/bin/env bash
set -euo pipefail

# Extracts and runs the real "Check DEPLOY_ENABLED, image_tag, and prod branch"
# shell block from .github/workflows/deploy.yml against valid and malicious inputs.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
WORKFLOW_FILE="$ROOT_DIR/.github/workflows/deploy.yml"

WORK_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "$WORK_DIR"
}
trap cleanup EXIT

STEP_SCRIPT="$WORK_DIR/preflight-step.sh"

node -e '
  const fs = require("node:fs");
  const lines = fs.readFileSync(process.argv[1], "utf8").split(/\r?\n/);
  const stepIdx = lines.findIndex((l) => l.includes("name: Check DEPLOY_ENABLED, image_tag, and prod branch"));
  if (stepIdx === -1) throw new Error("Could not find preflight step in deploy.yml");
  let runIdx = -1;
  for (let i = stepIdx + 1; i < lines.length; i++) {
    if (/^\s+run:\s*\|\s*$/.test(lines[i])) {
      runIdx = i;
      break;
    }
  }
  if (runIdx === -1) throw new Error("Could not find run: | block in preflight step");
  const baseIndent = lines[runIdx].match(/^(\s*)/)[1].length;
  const body = [];
  for (let i = runIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === "") {
      body.push("");
      continue;
    }
    const indent = line.match(/^(\s*)/)[1].length;
    if (indent <= baseIndent) break;
    body.push(line.slice(baseIndent + 2));
  }
  fs.writeFileSync(process.argv[2], "#!/usr/bin/env bash\n" + body.join("\n") + "\n", "utf8");
' "$WORKFLOW_FILE" "$STEP_SCRIPT"

run_case() {
  local name="$1"
  local expected_rc="$2"
  local input_env="$3"
  local git_ref="$4"
  local input_tag="$5"
  local out_file="$WORK_DIR/out-${name}.txt"
  local err_file="$WORK_DIR/err-${name}.txt"
  : > "$out_file"

  set +e
  DEPLOY_ENABLED="true" \
  EVENT_NAME="workflow_dispatch" \
  INPUT_ENV="$input_env" \
  GIT_REF="$git_ref" \
  COMMIT_SHA="abcdef1234567890" \
  INPUT_TAG="$input_tag" \
  GITHUB_OUTPUT="$out_file" \
  bash "$STEP_SCRIPT" >/dev/null 2>"$err_file"
  local rc=$?
  set -e

  if [ "$rc" -ne "$expected_rc" ]; then
    echo "FAIL [$name]: expected exit $expected_rc, got $rc" >&2
    echo "  GITHUB_OUTPUT:" >&2
    cat "$out_file" >&2
    echo "  stderr:" >&2
    cat "$err_file" >&2
    exit 1
  fi

  if [ "$expected_rc" -ne 0 ] && grep -q '^image_tag=' "$out_file"; then
    echo "FAIL [$name]: failed case must not write image_tag to GITHUB_OUTPUT" >&2
    cat "$out_file" >&2
    exit 1
  fi
}

echo "=== Testing real preflight block from .github/workflows/deploy.yml ==="

run_case "valid-tag" 0 "demo" "refs/heads/develop" "v1.2.3_abc-def"
grep -qx 'image_tag=v1.2.3_abc-def' "$WORK_DIR/out-valid-tag.txt"
echo "OK: valid tag accepted."

run_case "empty-tag" 0 "demo" "refs/heads/develop" ""
grep -qx 'image_tag=abcdef1234567890' "$WORK_DIR/out-empty-tag.txt"
echo "OK: empty tag defaults to COMMIT_SHA."

run_case "semicolon-injection" 1 "demo" "refs/heads/develop" "a;id"
if grep -q 'a;id' "$WORK_DIR/err-semicolon-injection.txt"; then
  echo "FAIL [semicolon-injection]: raw untrusted tag was echoed in stderr" >&2
  exit 1
fi
echo "OK: 'a;id' rejected without echoing raw tag."

NEWLINE_INJECTION=$'good\nimage_tag=x\x27; touch /tmp/pwned; \x27'
run_case "newline-injection" 1 "demo" "refs/heads/develop" "$NEWLINE_INJECTION"
if grep -q 'pwned' "$WORK_DIR/err-newline-injection.txt"; then
  echo "FAIL [newline-injection]: raw untrusted tag was echoed in stderr" >&2
  exit 1
fi
echo "OK: newline injection rejected without writing image_tag or echoing raw tag."

run_case "prod-non-main" 1 "prod" "refs/heads/develop" "v1.2.3"
echo "OK: prod deploy from non-main branch rejected."

run_case "prod-main" 0 "prod" "refs/heads/main" "v1.2.3"
grep -qx 'image_tag=v1.2.3' "$WORK_DIR/out-prod-main.txt"
echo "OK: prod deploy from main branch accepted."

echo "PASS: all deploy.yml preflight checks passed."
