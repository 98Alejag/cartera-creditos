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
  // Muestra el plan de cuotas recién generado.
  location.href = `credito.html?id=${credito.id}`;
});
