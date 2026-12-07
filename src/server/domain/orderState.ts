// Máquina de estados de un pedido. Toda transición pasa por canTransition().

export const ORDER_STATUSES = [
  "CREATED",
  "AWAITING_PAYMENT",
  "PAYMENT_REVIEW",
  "PAID",
  "PROCESSING",
  "COMPLETED",
  "CANCELLED",
  "REFUNDED",
  "FAILED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  CREATED: ["AWAITING_PAYMENT", "CANCELLED"],
  AWAITING_PAYMENT: ["PAYMENT_REVIEW", "CANCELLED", "FAILED"],
  PAYMENT_REVIEW: ["PAID", "FAILED", "CANCELLED"],
  PAID: ["PROCESSING", "REFUNDED"],
  PROCESSING: ["COMPLETED", "FAILED", "REFUNDED"],
  COMPLETED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
  FAILED: ["REFUNDED"],
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && (ORDER_STATUSES as readonly string[]).includes(value);
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function nextStatuses(from: OrderStatus): readonly OrderStatus[] {
  return TRANSITIONS[from];
}

export function isFinal(status: OrderStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

/** Texto para el cliente; nunca promete más de lo que el estado significa. */
export const STATUS_LABEL: Record<OrderStatus, string> = {
  CREATED: "Pedido creado",
  AWAITING_PAYMENT: "Esperando tu pago",
  PAYMENT_REVIEW: "Revisando tu pago",
  PAID: "Pago confirmado",
  PROCESSING: "Preparando tus Robux",
  COMPLETED: "Completado",
  CANCELLED: "Cancelado",
  REFUNDED: "Reembolsado",
  FAILED: "Con un problema",
};

/** Pasos que ve el cliente en el seguimiento, en orden. */
export const TRACK_STEPS: readonly OrderStatus[] = [
  "AWAITING_PAYMENT",
  "PAYMENT_REVIEW",
  "PAID",
  "PROCESSING",
  "COMPLETED",
];
