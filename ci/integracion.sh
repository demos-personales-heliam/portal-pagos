#!/usr/bin/env bash
# Prueba de integración del portal con un pagos-api real (Playwright).
# La usan dos pipelines: el de portal-pagos (contra el pagos-api que está en QA) y el de pagos-api
# (contra el build nuevo, antes de promoverlo). Recibe la URL del pagos-api real en PAGOS_API_URL.
set -euo pipefail
: "${PAGOS_API_URL:?Falta PAGOS_API_URL: la URL del pagos-api real}"
[ -d node_modules ] || npm ci --no-audit --no-fund
[ "${PW_SIN_INSTALAR:-}" = "1" ] || npx playwright install --with-deps chromium
rm -rf build/integracion
SUITE=integracion PAGOS_API_URL="$PAGOS_API_URL" npx playwright test tests/integracion
