// ================================================================================================================
// RAMA defecto/lista-vacia · DEFECTO INTRODUCIDO A PROPÓSITO PARA LA DEMO
//
// Qué pasó: para mostrar un título con el nombre del grupo ("Aprobado", "Pendiente"...) sobre el listado, el código
// toma el estado del PRIMER pago de la lista (cuerpo[0]). Supone que siempre hay al menos un pago, y además se
// borró la línea que mostraba "No hay pagos en este estado." cuando la lista viene vacía.
//
// Quién lo detecta: la PRUEBA DE CONTRATO DEL CONSUMER (tests/contrato, prueba "muestra un mensaje cuando no hay
// pagos"). El contrato 2.0.0 documenta que listarPagos puede responder una lista vacía (ejemplo sin_resultados,
// estado RECHAZADO). El mock de Microcks devuelve [] y el portal se cae: cuerpo[0] no existe, el navegador lanza
// "TypeError: Cannot read properties of undefined" y la pantalla queda en blanco en vez de mostrar el mensaje.
//
// Quién NO lo ve: probar a mano o contra el pagos-api real, donde casi siempre hay pagos. Las otras 6 pruebas de
// contrato pasan: el listado de aprobados funciona (y hasta muestra el título nuevo).
//
// De quién es la falla: del consumer. pagos-api cumple el contrato; el portal no maneja una respuesta que el
// contrato documenta. Busca "❌" para ver el error..
// ================================================================================================================

// Lógica del portal. Usa tres operaciones de pagos-api (contrato.json): obtenerPago, listarPagos y crearPago.
const $ = (id) => document.getElementById(id);

const ESTADOS = { PENDIENTE: 'Pendiente', APROBADO: 'Aprobado', RECHAZADO: 'Rechazado' };
// Mensajes por código de error del contrato: la app no depende del texto que manda pagos-api
const MENSAJES = {
  MONTO_INVALIDO: 'Revisa el monto: debe ser mayor que cero.',
  FONDOS_INSUFICIENTES: 'Fondos insuficientes: la cuenta de origen no tiene saldo para este pago.',
  PAGO_NO_ENCONTRADO: 'No encontramos ese pago.',
};

function formatoMonto(monto, moneda) {
  return new Intl.NumberFormat('es-CL', { style: 'currency', currency: moneda }).format(monto);
}

function tarjeta(p) {
  return `<article class="pago" data-id="${p.id}">
    <strong>${p.id}</strong>
    <span class="monto">${formatoMonto(p.monto, p.moneda)}</span>
    <span class="estado estado-${p.estado.toLowerCase()}">${ESTADOS[p.estado] || p.estado}</span>
  </article>`;
}

function aviso(contenedor, texto, tipo) {
  contenedor.innerHTML = `<p class="aviso ${tipo}">${texto}</p>`;
}

async function llamar(ruta, opciones) {
  const r = await fetch(`/api${ruta}`, opciones);
  const cuerpo = await r.json().catch(() => null);
  return { status: r.status, cuerpo };
}

$('form-consulta').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = $('id-pago').value.trim();
  const salida = $('resultado-consulta');
  const { status, cuerpo } = await llamar(`/pagos/${encodeURIComponent(id)}`);
  if (status === 200) salida.innerHTML = tarjeta(cuerpo);
  else if (status === 404) aviso(salida, `No encontramos el pago ${id}.`, 'error');
  else aviso(salida, 'El servicio de pagos no está disponible. Intenta más tarde.', 'error');
});

$('form-lista').addEventListener('submit', async (e) => {
  e.preventDefault();
  const estado = $('estado').value;
  const salida = $('resultado-lista');
  const { status, cuerpo } = await llamar(`/pagos?estado=${estado}`);
  if (status !== 200) return aviso(salida, 'El servicio de pagos no está disponible. Intenta más tarde.', 'error');
  // ❌ ERROR 1 (adrede): aquí se borró el manejo de la lista vacía. En main esta línea existe:
  //
  //      if (cuerpo.length === 0) return aviso(salida, 'No hay pagos en este estado.', 'vacio');
  //
  //    Sin ella, una lista vacía sigue de largo hasta la línea de abajo.
  //
  // ❌ ERROR 2 (adrede): cuerpo[0] supone que la lista tiene al menos un pago. Con una lista vacía, cuerpo[0] es
  //    undefined y "undefined.estado" lanza un TypeError: el resto de la función no se ejecuta y el usuario no ve
  //    nada. El contrato dice que la lista PUEDE venir vacía ("Pagos en ese estado. Puede ser una lista vacía.").
  // Muestra el nombre del grupo sobre los pagos
  const grupo = ESTADOS[cuerpo[0].estado];
  salida.innerHTML = `<p class="cuenta">${cuerpo.length} pago(s)</p><h3>${grupo}</h3>${cuerpo.map(tarjeta).join('')}`;
});

$('form-nuevo').addEventListener('submit', async (e) => {
  e.preventDefault();
  const datos = {
    monto: Number($('monto').value),
    moneda: $('moneda').value,
    cuentaOrigen: $('cuenta-origen').value.trim(),
    cuentaDestino: $('cuenta-destino').value.trim(),
  };
  const salida = $('resultado-nuevo');
  const { status, cuerpo } = await llamar('/pagos', { method: 'POST', body: JSON.stringify(datos) });
  if (status === 201) aviso(salida, `Pago ${cuerpo.id} creado: ${ESTADOS[cuerpo.estado]}.`, 'ok');
  else if (status === 400 || status === 422) aviso(salida, MENSAJES[cuerpo && cuerpo.codigo] || 'No se pudo crear el pago.', 'error');
  else aviso(salida, 'El servicio de pagos no está disponible. Intenta más tarde.', 'error');
});
