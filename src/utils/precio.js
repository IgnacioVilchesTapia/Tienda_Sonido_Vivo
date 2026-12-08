export function calcularPrecioFinal(producto) {
  if (!producto || !producto.precio) return 0;
  const descuento = Number(producto.descuento) || 0;
  if (descuento <= 0) return producto.precio;
  const conDescuento = producto.precio - (producto.precio * descuento) / 100;
  return Math.round(conDescuento / 10) * 10;
}
