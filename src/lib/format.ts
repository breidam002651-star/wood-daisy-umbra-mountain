export const CATEGORIES = [
  {
    name: "Kits de transformación",
    blurb: "Toyota, Nissan y body kits",
    imageHint: "kits",
  },
  { name: "Faros", blurb: "LED y halógenos por modelo", imageHint: "faros" },
  { name: "Stops", blurb: "Lámparas traseras", imageHint: "stops" },
  { name: "Exploradoras", blurb: "Por marca y versión", imageHint: "exploradoras" },
  { name: "Iluminación", blurb: "Direccionales, laterales y auxiliares", imageHint: "iluminacion" },
  { name: "Bomperes", blurb: "Delanteros y traseros", imageHint: "bomperes" },
  { name: "Persianas", blurb: "Pick-ups y camionetas", imageHint: "persianas" },
  { name: "Guardafangos", blurb: "Por marca y modelo", imageHint: "guardafangos" },
] as const;

export const PAYMENTS = [
  { id: "transferencia", label: "Transferencia bancaria" },
  { id: "llaves", label: "Llaves" },
  { id: "qr", label: "QR de llaves" },
  { id: "banco", label: "Consignación directa al banco" },
  { id: "punto", label: "Pago en punto de venta" },
] as const;

export type PaymentId = (typeof PAYMENTS)[number]["id"];

export const ORDER_STATUSES = [
  "nuevo",
  "confirmado",
  "pagado",
  "alistado",
  "enviado",
  "entregado",
  "cancelado",
] as const;

export const FREE_SHIPPING_FROM = 1_500_000;
export const HALF_SHIPPING_FROM = 600_000;
export const HALF_SHIPPING_UNTIL = 1_000_000;

export function cop(value: number | null | undefined, empty = "Cotizar") {
  const amount = Number(value ?? 0);
  if (!amount) return empty;
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function shippingQuote(total: number) {
  if (total <= 0) {
    return {
      code: "quote" as const,
      label: "Cuando el precio esté confirmado, el flete se calcula por WhatsApp.",
    };
  }
  if (total >= FREE_SHIPPING_FROM) {
    return { code: "free" as const, label: "Flete cubierto por DAMCAR." };
  }
  if (total >= HALF_SHIPPING_FROM && total <= HALF_SHIPPING_UNTIL) {
    return {
      code: "half" as const,
      label:
        "Flete 50/50. La parte del cliente se cobra en el total y el valor exacto se confirma por WhatsApp.",
    };
  }
  if (total > HALF_SHIPPING_UNTIL && total < FREE_SHIPPING_FROM) {
    return {
      code: "confirm" as const,
      label: "Entre $1.000.000 y $1.500.000 el flete se confirma por WhatsApp.",
    };
  }
  return {
    code: "customer" as const,
    label: "Por este monto el flete va a cargo del cliente y se cotiza por WhatsApp.",
  };
}

export function pickDiscount(
  subtotal: number,
  rules: { min_amount: number; percent: number }[],
) {
  const hit = rules
    .filter((rule) => subtotal >= Number(rule.min_amount) && Number(rule.percent) > 0)
    .sort((a, b) => Number(b.min_amount) - Number(a.min_amount))[0];
  if (!hit) return { percent: 0, amount: 0 };
  const percent = Number(hit.percent);
  return { percent, amount: Math.round((subtotal * percent) / 100) };
}

export function waLink(phone: string, text: string) {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function paymentLabel(id: string) {
  return PAYMENTS.find((item) => item.id === id)?.label ?? id;
}
