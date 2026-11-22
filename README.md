# portal-pagos

Consumer frontend de la demo de contract testing: portal web que consulta pagos, los lista por estado y crea pagos
nuevos. Un servidor Node entrega la página y reenvía `/api/*` a pagos-api (`PAGOS_API_URL`). La versión del contrato
que usa y lo que usa están en `contrato.json`.

## Pipeline del consumer frontend (`.github/workflows/pipeline.yml`)

| Cuándo | Job | Qué hace |
| --- | --- | --- |
| Pull request y main | 1. Prueba de contrato del consumer | Revisa `contrato.json` contra el contrato; publica en Microcks el mock de esa versión; corre Playwright con el portal apuntando al mock, ante cada casuística; registra el resultado y qué usa |
| Solo main | 2. Despliegue en QA | can-i-deploy: el pagos-api que está en QA implementa una versión compatible |
| Solo main | 3. Prueba de integración | Levanta el pagos-api real que está en QA y corre `tests/integracion` (componentes reales) |
| Solo main | 4. Despliegue en Producción | Espera aprobación; can-i-deploy: mismo build que en QA, integración aprobada y pagos-api compatible en Producción |

## Pruebas (Playwright)

| Carpeta | Contra qué | Qué valida |
| --- | --- | --- |
| `tests/contrato` | El portal, con pagos-api simulado por el mock de Microcks | Lo que ve el usuario ante cada casuística: pago aprobado, inexistente, lista con pagos, lista vacía, pago creado, monto inválido y fondos insuficientes |
| `tests/integracion` | El portal, con el pagos-api real | Crear un pago y consultarlo (estado), datos reales |

`ci/integracion.sh` corre la prueba de integración. La usan este pipeline y el de pagos-api.

## Ramas para la demo

| Rama | Qué cambia | Resultado esperado |
| --- | --- | --- |
| `feature/muestra-canal` | Fija 2.1.0 en `contrato.json` y muestra el canal | La prueba de contrato pasa contra el mock 2.1.0, pero can-i-deploy no lo deja llegar a QA mientras pagos-api 2.1.0 no esté ahí |
| `defecto/lista-vacia` | El listado supone que siempre hay al menos un pago | Falla la prueba de contrato con el ejemplo de lista vacía. Corrige el consumer |

## Correr en local

```bash
npm ci
PAGOS_API_URL=http://localhost:8080 npm start      # http://localhost:3000
```
