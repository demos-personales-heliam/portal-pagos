// Prueba E2E: un recorrido de negocio completo, con los tres componentes reales levantados juntos.
//   portal-pagos (lo que ve el cliente) → pagos-api (donde vive el pago) → conciliacion-api (lo que ve backoffice)
// No es contract testing ni integración de a pares: valida que el sistema, armado como está en QA, cumple el
// recorrido de punta a punta. Por eso son pocas pruebas, lentas y caras: las casuísticas ya se probaron antes.
// Recibe PAGOS_API_URL (para el portal) y CONCILIACION_URL.
const { test, expect } = require('@playwright/test');

const CONCILIACION_URL = (process.env.CONCILIACION_URL || 'http://localhost:8081').replace(/\/$/, '');

test('un pago creado en el portal aparece pendiente en el portal y en la conciliación, y se suma al resumen', async ({ page, request }) => {
  // Antes: cómo está el resumen de pendientes en conciliacion-api
  const antes = await (await request.get(`${CONCILIACION_URL}/conciliaciones?estado=PENDIENTE`)).json();
  const clpAntes = Number((antes.totalPorMoneda || {}).CLP || 0);

  // El cliente paga en el portal
  await page.goto('/');
  await page.getByLabel('Monto').fill('42000');
  await page.getByLabel('Moneda').selectOption('CLP');
  await page.getByRole('button', { name: 'Pagar' }).click();
  const confirmacion = page.locator('#resultado-nuevo');
  await expect(confirmacion).toContainText('creado: Pendiente');
  const id = (await confirmacion.textContent()).match(/pag-\d+/)[0];

  // El pago aparece en el listado de pendientes del portal
  await page.getByLabel('Estado', { exact: true }).selectOption('PENDIENTE');
  await page.getByRole('button', { name: 'Ver pagos' }).click();
  await expect(page.locator(`#resultado-lista .pago[data-id="${id}"] .estado`)).toHaveText('Pendiente');

  // Backoffice: conciliacion-api ve el mismo pago, todavía sin conciliar
  const conciliacion = await request.get(`${CONCILIACION_URL}/conciliaciones/${id}`);
  expect(conciliacion.status()).toBe(200);
  expect(await conciliacion.json()).toMatchObject({ pagoId: id, estadoPago: 'PENDIENTE', monto: 42000, moneda: 'CLP', conciliado: false });

  // Y el resumen de pendientes lo cuenta
  const despues = await (await request.get(`${CONCILIACION_URL}/conciliaciones?estado=PENDIENTE`)).json();
  expect(despues.cantidad).toBe(antes.cantidad + 1);
  expect(Number(despues.totalPorMoneda.CLP)).toBe(clpAntes + 42000);
});

test('un pago aprobado se ve igual para el cliente y para backoffice', async ({ page, request }) => {
  await page.goto('/');
  await page.getByLabel('Identificador del pago').fill('pag-001');
  await page.getByRole('button', { name: 'Consultar' }).click();
  const pago = page.locator('#resultado-consulta .pago');
  await expect(pago.locator('.estado')).toHaveText('Aprobado');
  await expect(pago.locator('.monto')).toHaveText('$150.000');

  const conciliacion = await request.get(`${CONCILIACION_URL}/conciliaciones/pag-001`);
  expect(await conciliacion.json()).toMatchObject({ pagoId: 'pag-001', estadoPago: 'APROBADO', monto: 150000, conciliado: true });
});
