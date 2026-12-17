import { EmptyState } from "@/components/account/empty-state";

export default function OrderNotFound() {
  return <EmptyState title="Order not found" text="We couldn't find this order in your account. Check the order number, or see all your orders." href="/account/orders" cta="View my orders" />;
}
