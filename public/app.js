// Lógica del portal. Usa tres operaciones de pagos-api (contrato.json): obtenerPago, listarPagos y crearPago.
const $ = (id) => document.getElementById(id);

const ESTADOS = { PENDIENTE: 'Pendiente', APROBADO: 'Aprobado', RECHAZADO: 'Rechazado' };
const CANALES = { WEB: 'Web', APP: 'App', SUCURSAL: 'Sucursal' };
// Mensajes por código de error del contrato: la app no depende del texto que manda pagos-api.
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
    ${p.canal ? `<span class="canal">Canal: ${CANALES[p.canal] || p.canal}</span>` : ''}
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
  if (cuerpo.length === 0) return aviso(salida, 'No hay pagos en este estado.', 'vacio');
  salida.innerHTML = `<p class="cuenta">${cuerpo.length} pago(s)</p>${cuerpo.map(tarjeta).join('')}`;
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
