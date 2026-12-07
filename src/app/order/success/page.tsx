import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { OrderSuccessView } from "@/components/OrderSuccessView";

export const metadata: Metadata = {
  title: "Заказ оформлен",
  robots: { index: false, follow: false },
};

export default function OrderSuccessPage() {
  return (
    <div className="container-app pt-8 lg:pt-12">
      <Breadcrumbs items={[{ label: "Подтверждение заказа" }]} />
      <OrderSuccessView />
    </div>
  );
}
