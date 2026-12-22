// Funciones que usan todas las vistas. La interfaz solo muestra lo que responde el API.
const $ = (selector) => document.querySelector(selector);
const pesos = (n) => '$' + n.toLocaleString('es-CO');
const estados = {
  al_dia: 'Al día', en_mora: 'En mora', terminado: 'Terminado',
  pagada: 'Pagada', parcial: 'Parcial', pendiente: 'Pendiente', vencida: 'Vencida',
};
const idDeLaUrl = () => new URLSearchParams(location.search).get('id');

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
}

// Estado con color según su valor.
function etiqueta(estado) {
  const span = document.createElement('span');
  span.className = `etiqueta ${estado}`;
  span.textContent = estados[estado];
  return span;
}

// textContent y append evitan que un nombre con HTML se ejecute en la página.
function fila(valores) {
  const tr = document.createElement('tr');
  for (const valor of valores) {
    const td = document.createElement('td');
    td.append(valor);
    tr.append(td);
  }
  return tr;
}

function enlace(texto, destino) {
  const a = document.createElement('a');
  a.textContent = texto;
  a.href = destino;
  return a;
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
