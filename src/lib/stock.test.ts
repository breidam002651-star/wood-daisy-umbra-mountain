import assert from "node:assert/strict";
import test from "node:test";
import { publishedStock, salePrice } from "./stock.ts";

test("existencias bajas quedan en 1", () => {
  assert.equal(publishedStock(0, "A"), 0);
  assert.equal(publishedStock(1, "A"), 1);
  assert.equal(publishedStock(4, "REF-10"), 1);
  assert.equal(publishedStock(5, "REF-10"), 1);
});

test("cerca de 10 unidades se publica 1 o 2, nunca más que la bodega", () => {
  const samples = ["135-1104LLD", "213-1122L-LD", "441-1917L-UE", "100-1101"];
  for (const code of samples) {
    const shown = publishedStock(10, code);
    assert.ok(shown === 1 || shown === 2, code);
    assert.ok(publishedStock(8, code) <= 2);
  }
  assert.equal(publishedStock(6, "SOLO-SEIS"), Math.min(6, publishedStock(6, "SOLO-SEIS")));
});

test("cantidades altas se publican en 3 o 5", () => {
  const highs = ["100-1101", "213-1410PXA", "C1001120", "441-1989UEL", "B4442001UEL"];
  for (const code of highs) {
    const shown = publishedStock(525, code);
    assert.ok(shown === 3 || shown === 5, `${code} -> ${shown}`);
  }
  assert.ok(publishedStock(21, "MEDIO") === 3 || publishedStock(21, "MEDIO") === 5);
});

test("el precio de venta incluye IVA, margen y redondeo", () => {
  assert.equal(salePrice(100000, 19, 0), 119000);
  assert.equal(salePrice(329903, 19, 30), 510400);
  assert.equal(salePrice(0, 19, 30), 0);
});
