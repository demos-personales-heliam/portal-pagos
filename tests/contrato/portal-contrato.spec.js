// Prueba de contrato del consumer: el portal contra el mock de Microcks de la versión fijada en contrato.json.
// Cada prueba usa una casuística del contrato (los ejemplos de cada respuesta) y valida lo que ve el usuario:
// éxito, errores de negocio y lista vacía. No repite las pruebas del provider.
const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test.describe('obtenerPago', () => {
  test('muestra un pago aprobado (ejemplo pago_aprobado, 200)', async ({ page }) => {
    await page.getByLabel('Identificador del pago').fill('pag-001');
    await page.getByRole('button', { name: 'Consultar' }).click();
    const pago = page.locator('#resultado-consulta .pago');
    await expect(pago).toContainText('pag-001');
    await expect(pago.locator('.monto')).toHaveText('$150.000');
    await expect(pago.locator('.estado')).toHaveText('Aprobado');
    // 2.1.0: el canal viene en el ejemplo pago_aprobado del contrato
    await expect(pago.locator('.canal')).toHaveText('Canal: Web');
  });

  test('avisa cuando el pago no existe (ejemplo pago_inexistente, 404)', async ({ page }) => {
    await page.getByLabel('Identificador del pago').fill('pag-999');
    await page.getByRole('button', { name: 'Consultar' }).click();
    await expect(page.locator('#resultado-consulta')).toHaveText('No encontramos el pago pag-999.');
  });
});

test.describe('listarPagos', () => {
  test('lista los pagos aprobados (ejemplo aprobados, 200)', async ({ page }) => {
    await page.getByLabel('Estado', { exact: true }).selectOption('APROBADO');
    await page.getByRole('button', { name: 'Ver pagos' }).click();
    await expect(page.locator('#resultado-lista .cuenta')).toHaveText('1 pago(s)');
    await expect(page.locator('#resultado-lista .pago')).toHaveCount(1);
  });

  test('muestra un mensaje cuando no hay pagos (ejemplo sin_resultados, lista vacía)', async ({ page }) => {
    await page.getByLabel('Estado', { exact: true }).selectOption('RECHAZADO');
    await page.getByRole('button', { name: 'Ver pagos' }).click();
    await expect(page.locator('#resultado-lista')).toHaveText('No hay pagos en este estado.');
  });
});

test.describe('crearPago', () => {
  async function pagar(page, monto) {
    await page.getByLabel('Monto').fill(String(monto));
    await page.getByRole('button', { name: 'Pagar' }).click();
  }

  test('confirma un pago creado (ejemplo pago_nuevo, 201)', async ({ page }) => {
    await pagar(page, 50000);
    await expect(page.locator('#resultado-nuevo')).toHaveText('Pago pag-100 creado: Pendiente.');
  });

  test('explica un monto inválido (ejemplo monto_invalido, 400)', async ({ page }) => {
    await pagar(page, -10);
    await expect(page.locator('#resultado-nuevo')).toHaveText('Revisa el monto: debe ser mayor que cero.');
  });

  test('explica fondos insuficientes (ejemplo fondos_insuficientes, 422)', async ({ page }) => {
    await pagar(page, 9999999);
    await expect(page.locator('#resultado-nuevo')).toContainText('Fondos insuficientes');
  });
});
