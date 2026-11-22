// Prueba de integración: el portal con el pagos-api real que está en QA. Ya no es contract testing.
// Valida lo que un mock no puede: datos reales y secuencias con estado (crear y luego consultar).
const { test, expect } = require('@playwright/test');

test('un pago creado se puede consultar y queda pendiente', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Monto').fill('42000');
  await page.getByRole('button', { name: 'Pagar' }).click();
  const confirmacion = page.locator('#resultado-nuevo');
  await expect(confirmacion).toContainText('creado: Pendiente');
  const id = (await confirmacion.textContent()).match(/pag-\d+/)[0];

  await page.getByLabel('Identificador del pago').fill(id);
  await page.getByRole('button', { name: 'Consultar' }).click();
  const pago = page.locator('#resultado-consulta .pago');
  await expect(pago).toContainText(id);
  await expect(pago.locator('.monto')).toHaveText('$42.000');
  await expect(pago.locator('.estado')).toHaveText('Pendiente');
});

test('el pago pag-001 se muestra con los datos reales', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Identificador del pago').fill('pag-001');
  await page.getByRole('button', { name: 'Consultar' }).click();
  await expect(page.locator('#resultado-consulta .estado')).toHaveText('Aprobado');
});

test('la lista de aprobados trae los pagos reales en ese estado', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Estado', { exact: true }).selectOption('APROBADO');
  await page.getByRole('button', { name: 'Ver pagos' }).click();
  await expect(page.locator('#resultado-lista .pago[data-id="pag-001"]')).toBeVisible();
  const estados = await page.locator('#resultado-lista .estado').allTextContents();
  expect(estados.every((e) => e === 'Aprobado')).toBe(true);
});
