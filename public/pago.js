const form = $('#form-pago');
// El formulario solo permite hoy. El API vuelve a validarlo.
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());

function prepararFecha() {
  form.fecha.min = form.fecha.max = form.fecha.value = hoy;
}

async function cargarCreditos(seleccionado) {
  const creditos = await api('');
  const opciones = creditos
    .filter((c) => c.saldo > 0 || String(c.id) === seleccionado)
    .map((c) => new Option(`${c.cedula} - ${c.nombre} (crédito ${c.id})`, c.id));
  form.credito.replaceChildren(new Option('Elige un crédito', ''), ...opciones);
  form.credito.value = seleccionado ?? '';
  mostrarSaldo(creditos.find((c) => String(c.id) === form.credito.value));
}

function mostrarSaldo(c) {
  $('#resumen').textContent = c ? `Saldo ${pesos(c.saldo)}. Estado: ${estados[c.estado]}.` : '';
}

form.credito.addEventListener('change', () => ejecutar(async () => {
  $('#aplicacion').replaceChildren();
  mostrarSaldo(form.credito.value ? await api('/' + form.credito.value) : null);
}));

alEnviar('#form-pago', async () => {
  const id = form.credito.value;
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
  prepararFecha();
  await cargarCreditos(id);
  mostrarMensaje(r.duplicado
    ? 'Esa referencia ya estaba registrada. No se guardó otro pago.'
    : 'Pago registrado.');
});

prepararFecha();
ejecutar(() => cargarCreditos(idDeLaUrl()));
