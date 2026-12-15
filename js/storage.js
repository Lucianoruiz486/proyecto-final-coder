// Claves con las que se guardan los datos del simulador en localStorage
const CLAVES_STORAGE = {
  carrito: "stockfitCarrito",
  historial: "stockfitHistorial",
  stock: "stockfitStock",
};

// Lee y convierte un valor guardado; si no existe o está dañado devuelve el valor por defecto
function leerDeStorage(clave, valorPorDefecto) {
  try {
    return JSON.parse(localStorage.getItem(clave)) || valorPorDefecto;
  } catch (error) {
    return valorPorDefecto;
  }
}

function guardarEnStorage(clave, valor) {
  localStorage.setItem(clave, JSON.stringify(valor));
}

function borrarDeStorage(clave) {
  localStorage.removeItem(clave);
}

// Vacía todo lo que guarda el simulador (carrito, historial y stock)
function vaciarStorage() {
  Object.values(CLAVES_STORAGE).forEach(borrarDeStorage);
}

const obtenerCarritoGuardado = () => leerDeStorage(CLAVES_STORAGE.carrito, []);
const guardarCarrito = (carrito) => guardarEnStorage(CLAVES_STORAGE.carrito, carrito);

const obtenerHistorialGuardado = () => leerDeStorage(CLAVES_STORAGE.historial, []);
const guardarHistorial = (historial) => guardarEnStorage(CLAVES_STORAGE.historial, historial);

const obtenerStockGuardado = () => leerDeStorage(CLAVES_STORAGE.stock, {});
const guardarStock = (stockPorProducto) => guardarEnStorage(CLAVES_STORAGE.stock, stockPorProducto);
