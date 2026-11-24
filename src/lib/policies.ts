export const POLICIES: Record<string, { title: string; body: string[] }> = {
  envios: {
    title: "Envíos",
    body: [
      "Despachamos a todo Colombia por transportadora. El tiempo habitual es de 1 a 5 días hábiles según la ciudad, una vez confirmado el pago y la disponibilidad.",
      "Si el pedido confirmado es mayor a $1.500.000, DAMCAR cubre el flete.",
      "Si el pedido queda entre $600.000 y $1.000.000, el flete se comparte 50/50. La parte del cliente se suma al cobro. El valor exacto se cierra por WhatsApp antes de consignar.",
      "Entre $1.000.001 y $1.499.999, y también por debajo de $600.000, el flete se cotiza por WhatsApp. No se despacha sin esa confirmación.",
      "Las imágenes del catálogo son de referencia. Antes de despachar verificamos año, versión y número de pines o conectores.",
    ],
  },
  garantia: {
    title: "Garantía",
    body: [
      "Tienes 15 días calendario desde que recibes la mercancía para reportar un daño de fábrica.",
      "La garantía cubre defectos de fabricación. No cubre golpes, mala instalación, piezas modificadas ni uso distinto al de la aplicación indicada.",
      "Para el reporte escribe por WhatsApp con la referencia, fotos del defecto y el número de pedido.",
    ],
  },
  cambios: {
    title: "Cambios y devoluciones",
    body: [
      "Si el error de modelo ocurrió al momento de solicitar el producto, puedes pedir la devolución dentro de los 3 días hábiles siguientes a la recepción.",
      "La pieza debe estar sin instalar, en su empaque y con los accesorios completos.",
      "El flete de regreso por error en la solicitud del cliente se coordina por WhatsApp.",
      "Un cambio por daño de fábrica sigue la política de garantía de 15 días.",
    ],
  },
  retracto: {
    title: "Derecho de retracto",
    body: [
      "En compras a distancia, el Estatuto del Consumidor (Ley 1480 de 2012) permite retractarte dentro de los cinco (5) días hábiles siguientes a la entrega, si la pieza está sin uso, sin instalar y con su empaque original.",
      "El retracto no aplica cuando la pieza se fabricó o se pidió bajo una especificación exclusiva tuya, ni cuando ya fue instalada.",
      "Para ejercerlo escribe a breidam002651@gmail.com o al WhatsApp 321 948 5863 con tu número de pedido.",
    ],
  },
  terminos: {
    title: "Términos y condiciones",
    body: [
      "DAMCAR Autopartes es operada por Breyder Damian Villadiego Duarte, persona natural, en Bogotá, Colombia. Correo: breidam002651@gmail.com. WhatsApp: 321 948 5863.",
      "Los precios se publican en pesos colombianos. Una referencia en “Cotizar” no tiene precio cerrado: se confirma por WhatsApp antes de pagar.",
      "El pedido queda en firme cuando confirmamos disponibilidad, precio, flete y el comprobante de pago, o cuando se acuerda el pago en punto de venta.",
      "Hay descuentos automáticos por monto de compra, visibles en el carrito. No se acumulan entre sí: aplica el tramo más alto que cumpla el subtotal.",
      "DAMCAR puede rechazar un pedido si la referencia no es compatible con el vehículo o si no hay inventario.",
    ],
  },
  datos: {
    title: "Política de datos personales",
    body: [
      "Responsable: Breyder Damian Villadiego Duarte, breidam002651@gmail.com, WhatsApp 321 948 5863, Bogotá.",
      "Tratamos nombre, teléfono, ciudad, dirección, correo y el detalle del pedido para cotizar, cobrar, despachar y atender garantía. No vendemos esa información.",
      "La base jurídica es la ejecución de la compraventa y tu autorización al enviar el pedido. Puedes conocer, actualizar o solicitar la supresión de tus datos escribiendo al correo, salvo que debamos conservarlos por una obligación legal o un reclamo vigente.",
      "Esta política se rige por la Ley 1581 de 2012 y el Decreto 1377 de 2013.",
    ],
  },
};
