// ===== Elementos del DOM =====
const entradaBusqueda = document.getElementById("entrada-busqueda");
const selectorCategoria = document.getElementById("selector-categoria");
const estadoCarga = document.getElementById("estado-carga");
const contenedorCatalogo = document.getElementById("catalogo");

const contadorCarrito = document.getElementById("contador-carrito");
const contenedorItemsCarrito = document.getElementById("items-carrito");
const textoSubtotal = document.getElementById("texto-subtotal");
const etiquetaAjuste = document.getElementById("etiqueta-ajuste");
const textoAjuste = document.getElementById("texto-ajuste");
const textoTotal = document.getElementById("texto-total");

const formularioCompra = document.getElementById("formulario-compra");
const entradaNombre = document.getElementById("entrada-nombre");
const entradaEmail = document.getElementById("entrada-email");
const selectorPago = document.getElementById("selector-pago");
const botonFinalizarCompra = document.getElementById("boton-finalizar-compra");
const botonVaciarCarrito = document.getElementById("boton-vaciar-carrito");

const contenedorHistorial = document.getElementById("historial");
const botonVaciarHistorial = document.getElementById("boton-vaciar-historial");
const botonRestablecer = document.getElementById("boton-restablecer");

// ===== Utilidades de formato =====
const formatearPrecio = (valor) => `$${valor.toLocaleString("es-AR")}`;

const formatearMonto = (valor) => (valor < 0 ? `-${formatearPrecio(Math.abs(valor))}` : formatearPrecio(valor));

// Evita que el texto escrito por el usuario se interprete como HTML
function escaparHtml(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ===== Librerías: Toastify (avisos) y Swal (ventanas de confirmación) =====
const coloresNotificacion = { exito: "#047857", error: "#b91c1c", info: "#1d4ed8" };

function notificar(texto, tipo = "info") {
  Toastify({
    text: texto,
    duration: 3000,
    close: true,
    gravity: "top",
    position: "right",
    style: { background: coloresNotificacion[tipo] || coloresNotificacion.info },
  }).showToast();
}

// Pregunta al usuario antes de una acción que borra datos; devuelve true si acepta
async function preguntarAlUsuario(titulo, texto, textoBoton) {
  const { isConfirmed } = await Swal.fire({
    title: titulo,
    text: texto,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: textoBoton,
    cancelButtonText: "Cancelar",
  });
  return isConfirmed;
}

function mostrarAgradecimiento({ numeroOperacion, total, cliente }) {
  return Swal.fire({
    icon: "success",
    title: "¡Gracias por tu compra!",
    text: `Operación ${numeroOperacion}. Total abonado: ${formatearPrecio(total)}. Te enviamos el comprobante a ${cliente.email}.`,
    confirmButtonText: "Seguir comprando",
  });
}

// ===== Estados de la pantalla =====
function alternarCarga(mostrar) {
  estadoCarga.classList.toggle("oculto", !mostrar);
}

function mostrarErrorDeCarga() {
  contenedorCatalogo.innerHTML = `
    <div class="mensaje-error" role="alert">
      <p>No pudimos cargar los productos en este momento. Revisá tu conexión e intentá de nuevo.</p>
      <button type="button" class="boton boton--primario" data-accion="reintentar">Reintentar</button>
    </div>`;
}

// ===== Renderizado dinámico =====
function renderizarSelectores(listaProductos, listaMediosDePago) {
  const categorias = [...new Set(listaProductos.map(({ categoria }) => categoria))];

  selectorCategoria.innerHTML = [
    `<option value="todas">Todas</option>`,
    ...categorias.map((categoria) => `<option value="${escaparHtml(categoria)}">${escaparHtml(categoria)}</option>`),
  ].join("");

  selectorPago.innerHTML = listaMediosDePago
    .map(({ id, nombre, ajustePorcentaje }) => {
      const detalleAjuste = ajustePorcentaje === 0 ? "" : ` (${ajustePorcentaje > 0 ? "+" : ""}${ajustePorcentaje}%)`;
      return `<option value="${id}">${escaparHtml(nombre)}${detalleAjuste}</option>`;
    })
    .join("");
}

// Dibuja una tarjeta por producto con template strings
function renderizarCatalogo(listaProductos, carrito) {
  if (listaProductos.length === 0) {
    contenedorCatalogo.innerHTML = `<p class="mensaje-vacio">No encontramos productos con esos filtros.</p>`;
    return;
  }

  contenedorCatalogo.innerHTML = listaProductos
    .map(({ id, nombre, categoria, precio, stock, imagen, descripcion }) => {
      const unidadesEnCarrito = carrito.find((item) => item.id === id)?.cantidad ?? 0;
      const sinStock = stock === 0;
      const limiteAlcanzado = unidadesEnCarrito >= stock;
      const textoBoton = sinStock ? "Sin stock" : limiteAlcanzado ? "Máximo en carrito" : "Agregar al carrito";

      return `
        <article class="tarjeta ${sinStock ? "tarjeta--agotado" : ""}">
          <img src="${imagen}" alt="${escaparHtml(nombre)}" width="300" height="200" loading="lazy">
          <span class="etiqueta">${escaparHtml(categoria)}</span>
          <h3>${escaparHtml(nombre)}</h3>
          <p class="tarjeta__descripcion">${escaparHtml(descripcion)}</p>
          <p class="tarjeta__precio">${formatearPrecio(precio)}</p>
          <p class="tarjeta__stock">${sinStock ? "Agotado" : `Stock: ${stock} unidades`}</p>
          <button type="button" class="boton boton--primario" data-accion="agregar" data-id="${id}" ${limiteAlcanzado ? "disabled" : ""}>${textoBoton}</button>
        </article>`;
    })
    .join("");
}

function renderizarCarrito(items, { subtotal, cantidadUnidades, porcentajeAjuste, montoAjuste, total }) {
  contadorCarrito.textContent = cantidadUnidades;

  contenedorItemsCarrito.innerHTML =
    items.length === 0
      ? `<p class="mensaje-vacio">Tu carrito está vacío. Sumá productos del catálogo.</p>`
      : items
          .map(({ id, nombre, precio, cantidad, imagen }) => `
            <article class="item-carrito">
              <img src="${imagen}" alt="" width="48" height="48">
              <div class="item-carrito__detalle">
                <h3>${escaparHtml(nombre)}</h3>
                <p>${formatearPrecio(precio)} c/u</p>
              </div>
              <p class="item-carrito__subtotal">${formatearPrecio(precio * cantidad)}</p>
              <div class="item-carrito__cantidad">
                <button type="button" class="boton boton--chico boton--secundario" data-accion="restar" data-id="${id}" aria-label="Quitar una unidad de ${escaparHtml(nombre)}">−</button>
                <span>${cantidad}</span>
                <button type="button" class="boton boton--chico boton--secundario" data-accion="sumar" data-id="${id}" aria-label="Agregar una unidad de ${escaparHtml(nombre)}">+</button>
                <button type="button" class="boton boton--chico boton--peligro" data-accion="quitar" data-id="${id}" aria-label="Quitar ${escaparHtml(nombre)} del carrito">✕</button>
              </div>
            </article>`)
          .join("");

  const tipoAjuste = porcentajeAjuste < 0 ? `Descuento (${Math.abs(porcentajeAjuste)}%)` : `Recargo (${porcentajeAjuste}%)`;
  etiquetaAjuste.textContent = porcentajeAjuste === 0 ? "Ajuste por medio de pago" : tipoAjuste;
  textoSubtotal.textContent = formatearPrecio(subtotal);
  textoAjuste.textContent = formatearMonto(montoAjuste);
  textoTotal.textContent = formatearPrecio(total);

  botonFinalizarCompra.disabled = items.length === 0;
}

function renderizarHistorial(compras) {
  contenedorHistorial.innerHTML =
    compras.length === 0
      ? `<p class="mensaje-vacio">Todavía no hiciste compras.</p>`
      : compras
          .map(({ numeroOperacion, fecha, productos, medioDePago, total }) => `
            <article class="compra">
              <h3>${numeroOperacion} <small>${fecha}</small></h3>
              <p>${productos.map(({ nombre, cantidad }) => `${cantidad} × ${escaparHtml(nombre)}`).join(", ")}</p>
              <p>${escaparHtml(medioDePago)} · <strong>${formatearPrecio(total)}</strong></p>
            </article>`)
          .join("");

  botonVaciarHistorial.disabled = compras.length === 0;
}
