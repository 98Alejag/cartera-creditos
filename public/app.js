// La interfaz solo muestra lo que responde el API. No calcula saldos ni estados.
const $ = (selector) => document.querySelector(selector);
const pesos = (n) => '$' + n.toLocaleString('es-CO');
const estados = {
  al_dia: 'Al día', en_mora: 'En mora', terminado: 'Terminado',
  pagada: 'Pagada', parcial: 'Parcial', pendiente: 'Pendiente', vencida: 'Vencida',
};
let creditoActual = null;

async function api(ruta, cuerpo) {
  const respuesta = await fetch('/api/creditos' + ruta, cuerpo && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  const datos = await respuesta.json();
  if (!respuesta.ok) throw new Error([].concat(datos.message).join('. '));
  return datos;
}

function mostrarMensaje(texto, esError) {
  const p = $('#mensaje');
  p.textContent = texto;
  p.className = esError ? 'error' : 'ok';
  p.hidden = false;
  p.scrollIntoView({ block: 'nearest' });
}

// textContent evita que un nombre con HTML se ejecute en la página.
function fila(valores) {
  const tr = document.createElement('tr');
  for (const valor of valores) {
    const td = document.createElement('td');
    td.append(valor);
    tr.append(td);
  }
  return tr;
}

async function cargarLista() {
  const cedula = $('#form-busqueda').cedula.value.trim();
  const creditos = await api('?cedula=' + encodeURIComponent(cedula));
  $('#lista').replaceChildren(...creditos.map((c) => {
    const boton = document.createElement('button');
    boton.textContent = 'Ver';
    boton.onclick = () => ejecutar(() => verCredito(c.id));
    return fila([c.cedula, c.nombre, pesos(c.saldo), estados[c.estado], boton]);
  }));
  if (!creditos.length) $('#lista').append(fila(['Sin resultados', '', '', '', '']));
}

async function verCredito(id) {
  const c = await api('/' + id);
  if (creditoActual !== id) {
    $('#aplicacion').replaceChildren();
    $('#form-pago').reset();
  }
  creditoActual = id;
  $('#detalle').hidden = false;
  $('#titulo-detalle').textContent = `Crédito ${c.id}: ${c.nombre} (${c.cedula})`;
  $('#resumen').textContent =
    `Total a pagar ${pesos(c.totalAPagar)}. Saldo ${pesos(c.saldo)}. Estado: ${estados[c.estado]}.`;
  $('#cuotas').replaceChildren(...c.cuotas.map((q) =>
    fila([q.numero, q.fechaVencimiento, pesos(q.valor), pesos(q.valorPagado), estados[q.estado]])));
  $('#pagos').replaceChildren(...c.pagos.map((p) => fila([p.referencia, p.fecha, pesos(p.monto)])));
}

// Muestra errores en pantalla y bloquea el botón para evitar doble clic.
async function ejecutar(accion, boton) {
  $('#mensaje').hidden = true;
  if (boton) boton.disabled = true;
  try {
    await accion();
  } catch (error) {
    mostrarMensaje(error.message, true);
  } finally {
    if (boton) boton.disabled = false;
  }
}

function alEnviar(selector, accion) {
  $(selector).addEventListener('submit', (evento) => {
    evento.preventDefault();
    ejecutar(() => accion(evento.target), evento.submitter);
  });
}

alEnviar('#form-busqueda', cargarLista);

alEnviar('#form-credito', async (form) => {
  const d = Object.fromEntries(new FormData(form));
  const credito = await api('', {
    cedula: d.cedula.trim(),
    nombre: d.nombre,
    valorEquipo: Number(d.valorEquipo),
    cuotaInicial: Number(d.cuotaInicial),
    numeroCuotas: Number(d.numeroCuotas),
    fechaInicio: d.fechaInicio,
  });
  form.reset();
  await cargarLista();
  await verCredito(credito.id);
  mostrarMensaje('Crédito creado.');
});

alEnviar('#form-pago', async (form) => {
  const d = Object.fromEntries(new FormData(form));
  const r = await api(`/${creditoActual}/pagos`, {
    monto: Number(d.monto), fecha: d.fecha, referencia: d.referencia,
  });
  form.reset();
  const lista = document.createElement('ul');
  for (const a of r.aplicadoA) {
    const li = document.createElement('li');
    li.textContent = `Cuota ${a.cuota}: ${pesos(a.valorAplicado)}. Saldo de la cuota hoy: ${pesos(a.saldoCuota)}.`;
    lista.append(li);
  }
  $('#aplicacion').replaceChildren(`El pago ${r.pago.referencia} se aplicó así:`, lista);
  await verCredito(creditoActual);
  await cargarLista();
  mostrarMensaje(r.duplicado
    ? 'Esa referencia ya estaba registrada. No se guardó otro pago.'
    : 'Pago registrado.');
});

ejecutar(cargarLista);
