async function verCredito() {
  const id = idDeLaUrl();
  if (!id) throw new Error('Elige un crédito en la lista');
  const c = await api('/' + encodeURIComponent(id));
  $('#titulo').textContent = `Crédito ${c.id}: ${c.nombre} (${c.cedula})`;
  $('#resumen').textContent =
    `${c.equipo}. Total a pagar ${pesos(c.totalAPagar)}. Saldo ${pesos(c.saldo)}. Estado: ${estados[c.estado]}.`;
  $('#ir-a-pagar').href = `pago.html?id=${c.id}`;
  $('#ir-a-pagar').hidden = c.saldo === 0;
  $('#cuotas').replaceChildren(...c.cuotas.map((q) =>
    fila([q.numero, q.fechaVencimiento, pesos(q.valor), pesos(q.valorPagado), etiqueta(q.estado)])));
  $('#pagos').replaceChildren(...c.pagos.map((p) => fila([p.referencia, p.fecha, pesos(p.monto)])));
}

ejecutar(verCredito);
