/** Cupo que ve el cliente. Nunca es la existencia de bodega. */
export function publishedStock(realQty: number, code: string): number {
  const qty = Math.max(0, Math.floor(Number(realQty) || 0));
  if (qty <= 0) return 0;
  let hash = 0;
  for (let i = 0; i < code.length; i += 1) {
    hash = (hash + code.charCodeAt(i) * (i + 1)) % 997;
  }
  if (qty <= 5) return 1;
  if (qty <= 20) return Math.min(qty, 1 + (hash % 2));
  return Math.min(qty, hash % 2 === 0 ? 5 : 3);
}

/** Precio de mostrador en pesos enteros, redondeado a la centena. */
export function salePrice(costNet: number, ivaPercent: number, marginPercent: number): number {
  const net = Math.max(0, Math.round(Number(costNet) || 0));
  const iva = Math.max(0, Number(ivaPercent) || 0);
  const margin = Math.max(0, Number(marginPercent) || 0);
  const withTax = Math.round((net * (100 + iva)) / 100);
  const raw = (withTax * (100 + margin)) / 100;
  return Math.max(0, Math.round(raw / 100) * 100);
}

export function availabilityLabel(product: {
  price: number;
  track_stock: boolean;
  stock: number;
}): string {
  if (!product.price) return "Cotizar";
  if (product.track_stock && product.stock <= 0) return "Agotado";
  if (product.track_stock && product.stock <= 2) return `Últimas ${product.stock}`;
  if (product.track_stock) return `${product.stock} en línea`;
  return "Consultar stock";
}
