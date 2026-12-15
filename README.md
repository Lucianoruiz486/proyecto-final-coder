# StockFit - Tienda online de indumentaria deportiva

Proyecto final del curso de JavaScript: un simulador de compra online. El circuito completo es **catálogo → carrito → medio de pago → compra → historial**, con stock que se descuenta y datos que se guardan en el navegador.

## Estructura
```
├── index.html
├── README.md
├── css/style.css
├── js/
│   ├── storage.js     # localStorage: guardar, modificar, borrar y vaciar
│   ├── interfaz.js    # elementos del DOM, renderizado y librerías (Toastify y SweetAlert2)
│   └── main.js        # fetch, lógica de la tienda y eventos
├── data/
│   ├── productos.json         # base de datos simulada: catálogo
│   └── medios-de-pago.json    # medios de pago con descuento o recargo
└── assets/img/        # logo e imágenes de los productos (SVG livianos)
```

## Cómo ejecutarlo
Como la tienda lee sus datos con `fetch`, **no se puede abrir con doble clic**: hay que servirla.
- **Live Server (VS Code):** clic derecho sobre `index.html` → *Open with Live Server*.
- **GitHub Pages:** *Settings → Pages → Branch: main / (root)*, y abrir el link generado.

Hace falta conexión a internet porque Toastify y SweetAlert2 se cargan por CDN. No hay registro ni login, y los datos de compra vienen **precargados** (son de fantasía).

## Guía de uso
1. **Explorar:** el catálogo se carga desde `data/productos.json`. Se puede buscar escribiendo y filtrar por categoría.
2. **Agregar al carrito:** botón *Agregar al carrito*. No deja superar el stock disponible.
3. **Modificar:** en el carrito se puede sumar, restar o quitar cada producto, y vaciar el carrito entero (con confirmación).
4. **Elegir medio de pago:** la transferencia tiene 10% de descuento y el efectivo 5%; el total se recalcula al instante.
5. **Finalizar compra:** valida los datos, descuenta el stock, guarda la compra en el historial, borra el carrito y muestra el agradecimiento.
6. **Historial:** *Mis compras* lista las operaciones y se puede vaciar.
7. **Restablecer simulador:** borra lo guardado y vuelve a pedir los datos originales.

El carrito, el historial y el stock se guardan en `localStorage`: si se recarga la página, siguen ahí.

## Criterios de evaluación y dónde se cumplen
| Criterio | Dónde está |
|---|---|
| Uso de DOM (20%) | Todo se dibuja y se maneja desde JS (`interfaz.js`); sin `prompt`, `alert` ni `confirm` |
| Arrays y objetos con JSON y fetch (15%) | Todos los arrays de objetos están en `data/*.json` y se piden con `fetch` en `iniciarSimulador()` |
| Funciones de orden superior (15%) | `map`, `filter`, `find`, `reduce`, `some` en `main.js`, y `forEach` para actualizar el stock |
| Storage y operadores (8%) | `storage.js`: guardar, borrar y vaciar; el carrito se modifica y se guarda. Ternario, `\|\|`, `??`, `?.` y destructuring en todos los archivos |
| Asincronismo (15%) | `pedirJson()` y `iniciarSimulador()`: `async/await` con `try/catch/finally`; si falla, mensaje claro y botón *Reintentar* |
| Librerías (8%) | Toastify (avisos) y SweetAlert2 (confirmaciones y agradecimiento) |
| Lógica completa (15%) | Circuito de compra de punta a punta, con stock, medio de pago, historial y reinicio |
| Código claro (4%) | Nombres semánticos, 3 archivos JS con `defer` en el `head`, sin código comentado |

## Checklist de pruebas manuales
- [ ] Al abrir se ve "Cargando productos…" y 10 productos (uno agotado).
- [ ] Agregar productos, sumar, restar y quitar; no deja pasar del stock.
- [ ] Cambiar el medio de pago actualiza el total.
- [ ] Finalizar compra: aparece el agradecimiento, baja el stock y se vacía el carrito.
- [ ] Recargar con F5: el historial y el stock se mantienen; un carrito a medio armar también.
- [ ] Vaciar carrito, vaciar historial y restablecer piden confirmación.
- [ ] Sin errores en rojo en F12 → Console.
