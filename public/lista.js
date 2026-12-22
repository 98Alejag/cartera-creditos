async function cargarLista() {
  const cedula = $('#form-busqueda').cedula.value.trim();
  const creditos = await api('?cedula=' + encodeURIComponent(cedula));
  $('#lista').replaceChildren(...creditos.map((c) => {
    const acciones = document.createElement('span');
    acciones.append(enlace('Ver', `credito.html?id=${c.id}`));
    if (c.saldo > 0) acciones.append(' | ', enlace('Pagar', `pago.html?id=${c.id}`));
    return fila([c.cedula, c.nombre, c.equipo, pesos(c.saldo), etiqueta(c.estado), acciones]);
  }));
  if (!creditos.length) $('#lista').append(fila(['Sin resultados', '', '', '', '', '']));
}

alEnviar('#form-busqueda', cargarLista);
ejecutar(cargarLista);
