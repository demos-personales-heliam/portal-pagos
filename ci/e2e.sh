#!/usr/bin/env bash
# Prueba E2E del sistema de pagos (Playwright): portal-pagos + pagos-api + conciliacion-api, todos reales.
# La usan los pipelines de entrega de los tres repositorios, con los componentes tal como están en QA y el build
# nuevo del que se está entregando. Recibe PAGOS_API_URL y CONCILIACION_URL; el portal lo levanta Playwright.
set -euo pipefail
: "${PAGOS_API_URL:?Falta PAGOS_API_URL: la URL del pagos-api real}"
: "${CONCILIACION_URL:?Falta CONCILIACION_URL: la URL de la conciliacion-api real}"
[ -d node_modules ] || npm ci --no-audit --no-fund
[ "${PW_SIN_INSTALAR:-}" = "1" ] || npx playwright install --with-deps chromium
rm -rf build/e2e
SUITE=e2e PAGOS_API_URL="$PAGOS_API_URL" CONCILIACION_URL="$CONCILIACION_URL" npx playwright test tests/e2e
