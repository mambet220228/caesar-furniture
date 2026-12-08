export const ORDER_STATUSES = [
  { value: "new", label: "Новый" },
  { value: "confirmed", label: "Подтверждён" },
  { value: "assembling", label: "Собирается" },
  { value: "delivering", label: "Доставляется" },
  { value: "completed", label: "Выполнен" },
  { value: "cancelled", label: "Отменён" },
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number]["value"];

export function orderStatusLabel(status: string) {
  return ORDER_STATUSES.find((item) => item.value === status)?.label ?? status;
}

export function isOrderStatus(value: string): value is OrderStatus {
  return ORDER_STATUSES.some((item) => item.value === value);
}
