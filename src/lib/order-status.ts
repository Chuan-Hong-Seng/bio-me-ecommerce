/* Order status rules shared by the admin pages and their server actions. */
import type { OrderStatus } from "./account-data";

export const orderSteps: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered"];

/** Which status each status may move to. Delivered and cancelled orders can be reopened. */
export const nextStatuses: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled", "pending"],
  shipped: ["delivered", "cancelled", "confirmed"],
  delivered: ["shipped"],
  cancelled: ["pending"],
};

/** The usual next step, shown as the main button. */
export const forwardStep: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  pending: { to: "confirmed", label: "Confirm order" },
  confirmed: { to: "shipped", label: "Mark as shipped" },
  shipped: { to: "delivered", label: "Mark as delivered" },
  cancelled: { to: "pending", label: "Reopen order" },
};

export const statusMessage: Record<OrderStatus, string> = {
  pending: "Order moved back to pending",
  confirmed: "Order confirmed",
  shipped: "Order marked as shipped",
  delivered: "Order marked as delivered",
  cancelled: "Order cancelled",
};
