// ===================================================
// StockFit - Proyecto final: tienda online de indumentaria deportiva
// Circuito: catálogo (fetch) -> carrito -> medio de pago -> compra -> historial
// ===================================================

const RUTA_PRODUCTOS = "data/productos.json";
const RUTA_MEDIOS_DE_PAGO = "data/medios-de-pago.json";
const DATOS_CLIENTE_DEMO = { nombre: "Juan Pérez", email: "juan.perez@example.com" };
const EXPRESION_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let productos = [];
let mediosDePago = [];
let carrito = [];
let historialCompras = [];

// ===================================================
// 1. Datos: fetch con async/await
// ===================================================

// Pide un archivo JSON y valida que la respuesta sea exitosa (fetch no falla con un 404)
async function pedirJson(ruta) {
  const respuesta = await fetch(ruta);
  if (!respuesta.ok) {
    throw new Error(`Respuesta no exitosa (${respuesta.status}) al pedir ${ruta}`);
  }
  return respuesta.json();
}

// Carga productos y medios de pago, recupera lo guardado y dibuja la tienda
async function iniciarSimulador() {
  alternarCarga(true);

  try {
    const [productosBase, mediosBase] = await Promise.all([
      pedirJson(RUTA_PRODUCTOS),
      pedirJson(RUTA_MEDIOS_DE_PAGO),
    ]);

    // El stock de compras anteriores se guarda en storage y pisa al del JSON
    const stockGuardado = obtenerStockGuardado();
    productos = productosBase.map((producto) => ({
      ...producto,
      stock: stockGuardado[producto.id] ?? producto.stock,
    }));
    mediosDePago = mediosBase;

    carrito = depurarCarrito(obtenerCarritoGuardado());
    const historialGuardado = obtenerHistorialGuardado();
    historialCompras = Array.isArray(historialGuardado) ? historialGuardado : [];

    renderizarSelectores(productos, mediosDePago);
    precargarFormulario();
    actualizarVista();

    if (carrito.length > 0) {
      notificar("Recuperamos tu carrito guardado.", "info");
    }
  } catch (error) {
    mostrarErrorDeCarga();
    notificar("No pudimos cargar los productos. Intentá de nuevo en unos minutos.", "error");
  } finally {
    alternarCarga(false);
  }
}

// ===================================================
// 2. Consultas y cálculos (funciones de orden superior)
// ===================================================

const buscarProductoPorId = (idProducto) => productos.find(({ id }) => id === idProducto);

// find + OR: el medio elegido o, si no hay, el primero de la lista
const obtenerMedioElegido = () => mediosDePago.find(({ id }) => id === selectorPago.value) || mediosDePago[0];

// filter: productos que coinciden con la búsqueda y la categoría
function obtenerProductosVisibles() {
  const textoBuscado = entradaBusqueda.value.trim().toLowerCase();
  const categoriaElegida = selectorCategoria.value || "todas";

  return productos.filter(
    ({ nombre, categoria }) =>
      nombre.toLowerCase().includes(textoBuscado) && (categoriaElegida === "todas" || categoria === categoriaElegida)
  );
}

// Descarta del carrito lo guardado que ya no existe o supera el stock disponible
function depurarCarrito(carritoGuardado) {
  const listaGuardada = Array.isArray(carritoGuardado) ? carritoGuardado : [];

  return listaGuardada
    .map(({ id, cantidad }) => ({
      id,
      cantidad: Math.min(Number(cantidad) || 0, buscarProductoPorId(id)?.stock ?? 0),
    }))
    .filter(({ cantidad }) => cantidad > 0);
}

// map: une cada ítem del carrito con los datos de su producto
const detallarCarrito = () => carrito.map(({ id, cantidad }) => ({ ...buscarProductoPorId(id), cantidad }));

// reduce: subtotal, unidades y total según el medio de pago
function calcularTotales(items, medioDePago) {
  const subtotal = items.reduce((acumulado, { precio, cantidad }) => acumulado + precio * cantidad, 0);
  const cantidadUnidades = items.reduce((acumulado, { cantidad }) => acumulado + cantidad, 0);
  const porcentajeAjuste = medioDePago?.ajustePorcentaje ?? 0;
  const montoAjuste = Math.round((subtotal * porcentajeAjuste) / 100);

  return { subtotal, cantidadUnidades, porcentajeAjuste, montoAjuste, total: subtotal + montoAjuste };
}

// Devuelve el primer ítem cuya cantidad supera el stock (omite los de cantidad 0)
function encontrarItemSinStock(items) {
  for (const item of items) {
    if (item.cantidad === 0) {
      continue;
    }
    if (item.cantidad > item.stock) {
      return item;
    }
  }
  return undefined;
}

const obtenerStockPorProducto = () => Object.fromEntries(productos.map(({ id, stock }) => [id, stock]));

// ===================================================
// 3. Vista
// ===================================================

function actualizarVista() {
  const items = detallarCarrito();

  renderizarCatalogo(obtenerProductosVisibles(), carrito);
  renderizarCarrito(items, calcularTotales(items, obtenerMedioElegido()));
  renderizarHistorial(historialCompras);
}

function precargarFormulario() {
  entradaNombre.value = DATOS_CLIENTE_DEMO.nombre;
  entradaEmail.value = DATOS_CLIENTE_DEMO.email;
}

// ===================================================
// 4. Acciones del carrito (storage: guardar, modificar, borrar y vaciar)
// ===================================================

function agregarAlCarrito(idProducto) {
  const producto = buscarProductoPorId(idProducto);
  const itemExistente = carrito.find(({ id }) => id === idProducto);
  const cantidadActual = itemExistente?.cantidad ?? 0;

  if (producto === undefined || cantidadActual >= producto.stock) {
    notificar("No hay más unidades disponibles de este producto.", "error");
    return;
  }

  if (itemExistente) {
    itemExistente.cantidad += 1;
  } else {
    carrito.push({ id: idProducto, cantidad: 1 });
  }

  guardarCarrito(carrito);
  notificar(`${producto.nombre} agregado al carrito.`, "exito");
  actualizarVista();
}

function cambiarCantidad(idProducto, variacion) {
  const item = carrito.find(({ id }) => id === idProducto);
  const producto = buscarProductoPorId(idProducto);

  if (item === undefined || producto === undefined) {
    return;
  }

  const nuevaCantidad = item.cantidad + variacion;

  if (nuevaCantidad > producto.stock) {
    notificar(`Solo quedan ${producto.stock} unidades de ${producto.nombre}.`, "error");
    return;
  }
  if (nuevaCantidad <= 0) {
    quitarDelCarrito(idProducto);
    return;
  }

  item.cantidad = nuevaCantidad;
  guardarCarrito(carrito);
  actualizarVista();
}

function quitarDelCarrito(idProducto) {
  carrito = carrito.filter(({ id }) => id !== idProducto);
  guardarCarrito(carrito);
  notificar("Producto quitado del carrito.", "info");
  actualizarVista();
}

async function vaciarCarrito() {
  if (carrito.length === 0) {
    notificar("Tu carrito ya está vacío.", "info");
    return;
  }

  const aceptado = await preguntarAlUsuario("¿Vaciar el carrito?", "Se van a quitar todos los productos.", "Sí, vaciar");
  if (!aceptado) {
    return;
  }

  carrito = [];
  borrarDeStorage(CLAVES_STORAGE.carrito);
  notificar("Carrito vaciado.", "info");
  actualizarVista();
}

// ===================================================
// 5. Compra
// ===================================================

function crearCompra(items, nombreCliente, emailCliente) {
  const medioDePago = obtenerMedioElegido();
  const { subtotal, montoAjuste, total } = calcularTotales(items, medioDePago);

  return {
    numeroOperacion: `OP-${Date.now().toString().slice(-6)}`,
    fecha: new Date().toLocaleString("es-AR"),
    cliente: { nombre: nombreCliente, email: emailCliente },
    medioDePago: medioDePago.nombre,
    productos: items.map(({ nombre, cantidad, precio }) => ({ nombre, cantidad, precio })),
    subtotal,
    montoAjuste,
    total,
  };
}

// Valida los datos, descuenta el stock, guarda la compra y limpia el carrito
async function finalizarCompra(evento) {
  evento.preventDefault();

  const nombreCliente = entradaNombre.value.trim();
  const emailCliente = entradaEmail.value.trim();
  const items = detallarCarrito();

  if (items.length === 0) {
    notificar("Agregá productos al carrito para comprar.", "error");
    return;
  }
  if (nombreCliente.length < 3) {
    notificar("Ingresá tu nombre y apellido.", "error");
    return;
  }
  if (!EXPRESION_EMAIL.test(emailCliente)) {
    notificar("Ingresá un correo electrónico válido.", "error");
    return;
  }

  const itemSinStock = encontrarItemSinStock(items);
  if (itemSinStock) {
    notificar(`Ya no alcanza el stock de ${itemSinStock.nombre}. Ajustá la cantidad.`, "error");
    return;
  }

  const compra = crearCompra(items, nombreCliente, emailCliente);

  items.forEach(({ id, cantidad }) => {
    buscarProductoPorId(id).stock -= cantidad;
  });
  guardarStock(obtenerStockPorProducto());

  historialCompras.unshift(compra);
  guardarHistorial(historialCompras);

  carrito = [];
  borrarDeStorage(CLAVES_STORAGE.carrito);

  precargarFormulario();
  actualizarVista();
  await mostrarAgradecimiento(compra);
}

// ===================================================
// 6. Historial y restablecimiento
// ===================================================

async function vaciarHistorial() {
  const aceptado = await preguntarAlUsuario("¿Vaciar el historial?", "Se van a borrar todas tus compras anteriores.", "Sí, vaciar");
  if (!aceptado) {
    return;
  }

  historialCompras = [];
  borrarDeStorage(CLAVES_STORAGE.historial);
  notificar("Historial vaciado.", "info");
  actualizarVista();
}

async function restablecerSimulador() {
  const aceptado = await preguntarAlUsuario(
    "¿Restablecer el simulador?",
    "Se borrarán el carrito, el historial y el stock guardado, y se volverán a pedir los datos originales.",
    "Sí, restablecer"
  );
  if (!aceptado) {
    return;
  }

  vaciarStorage();
  await iniciarSimulador();
  notificar("Simulador restablecido.", "exito");
}

// ===================================================
// 7. Eventos
// ===================================================

// Un solo click en cada contenedor: las tarjetas y los ítems se vuelven a dibujar,
// por eso se lee qué botón se tocó desde su dataset
contenedorCatalogo.addEventListener("click", (evento) => {
  const { accion, id } = evento.target.dataset;

  if (accion === "agregar") {
    agregarAlCarrito(Number(id));
  } else if (accion === "reintentar") {
    iniciarSimulador();
  }
});

contenedorItemsCarrito.addEventListener("click", (evento) => {
  const { accion, id } = evento.target.dataset;
  const idProducto = Number(id);

  switch (accion) {
    case "sumar":
      cambiarCantidad(idProducto, 1);
      break;
    case "restar":
      cambiarCantidad(idProducto, -1);
      break;
    case "quitar":
      quitarDelCarrito(idProducto);
      break;
  }
});

entradaBusqueda.addEventListener("keyup", actualizarVista);
selectorCategoria.addEventListener("change", actualizarVista);
selectorPago.addEventListener("change", actualizarVista);
formularioCompra.addEventListener("submit", finalizarCompra);
botonVaciarCarrito.addEventListener("click", vaciarCarrito);
botonVaciarHistorial.addEventListener("click", vaciarHistorial);
botonRestablecer.addEventListener("click", restablecerSimulador);

iniciarSimulador();
