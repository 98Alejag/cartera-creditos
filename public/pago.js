const formCliente = $('#form-cliente');
const form = $('#form-pago');
// El formulario solo permite hoy. El API vuelve a validarlo.
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());

function prepararFecha() {
  form.fecha.min = form.fecha.max = form.fecha.value = hoy;
}

// Escribe la referencia que sugiere el API. No pisa la que haya digitado la cajera.
let referenciaEditada = false;

async function sugerirReferencia() {
  const id = form.elements.credito.value;
  if (referenciaEditada || !id) return;
  form.referencia.value = '';
  const credito = await api('/' + id);
  // Si mientras tanto se eligió otro crédito o se digitó algo, no se cambia.
  if (!referenciaEditada && form.elements.credito.value === id) {
    form.referencia.value = credito.referenciaSugerida;
  }
}

form.referencia.addEventListener('input', () => {
  referenciaEditada = form.referencia.value !== '';
});
$('#creditos').addEventListener('change', () => ejecutar(sugerirReferencia));

// Una tarjeta por cada crédito activo del cliente.
function opcion(c, seleccionado) {
  const radio = document.createElement('input');
  radio.type = 'radio';
  radio.name = 'credito';
  radio.value = c.id;
  radio.required = true;
  radio.checked = String(c.id) === seleccionado;

  const equipo = document.createElement('strong');
  equipo.textContent = c.equipo;
  const detalle = document.createElement('span');
  detalle.textContent = `Crédito ${c.id} de ${c.nombre}. Saldo ${pesos(c.saldo)}.`;

  const tarjeta = document.createElement('label');
  tarjeta.className = 'opcion';
  tarjeta.append(radio, equipo, detalle, etiqueta(c.estado));
  return tarjeta;
}

async function buscarCreditos(seleccionado) {
  form.hidden = true;
  const cedula = formCliente.cedula.value.trim();
  const creditos = await api(`?activos=true&cedula=${encodeURIComponent(cedula)}`);
  // Si solo hay un crédito activo, queda elegido.
  if (creditos.length === 1) seleccionado = String(creditos[0].id);
  $('#creditos').replaceChildren(...creditos.map((c) => opcion(c, seleccionado)));
  form.hidden = creditos.length === 0;
  await sugerirReferencia();
  return creditos.length;
}

formCliente.cedula.addEventListener('input', () => {
  // Otro cliente: se descarta lo digitado.
  form.hidden = true;
  form.reset();
  referenciaEditada = false;
  prepararFecha();
  $('#aplicacion').replaceChildren();
});

alEnviar('#form-cliente', async () => {
  $('#aplicacion').replaceChildren();
  if (!(await buscarCreditos())) mostrarMensaje('Esa cédula no tiene créditos activos.', true);
});

alEnviar('#form-pago', async () => {
  const id = form.elements.credito.value;
  const r = await api(`/${id}/pagos`, {
    monto: Number(form.monto.value), fecha: form.fecha.value, referencia: form.referencia.value,
  });
  const lista = document.createElement('ul');
  for (const a of r.aplicadoA) {
    const li = document.createElement('li');
    li.textContent = `Cuota ${a.cuota}: ${pesos(a.valorAplicado)}. Saldo de la cuota hoy: ${pesos(a.saldoCuota)}.`;
    lista.append(li);
  }
  $('#aplicacion').replaceChildren(
    `El pago ${r.pago.referencia} se aplicó así:`, lista, enlace('Ver el plan de cuotas', `credito.html?id=${id}`));
  form.reset();
  referenciaEditada = false;
  prepararFecha();
  await buscarCreditos(id);
  mostrarMensaje(r.duplicado
    ? 'Esa referencia ya estaba registrada. No se guardó otro pago.'
    : 'Pago registrado.');
});

prepararFecha();

// Al llegar desde "Pagar", carga la cédula y deja elegido ese crédito.
if (idDeLaUrl()) {
  ejecutar(async () => {
    const credito = await api('/' + encodeURIComponent(idDeLaUrl()));
    formCliente.cedula.value = credito.cedula;
    await buscarCreditos(String(credito.id));
  });
}
