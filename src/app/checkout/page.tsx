import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CheckoutView } from "@/components/CheckoutView";

export const metadata: Metadata = {
  title: "Оформление заказа",
  description: "Демонстрационное оформление заказа CAESAR FURNITURE: заказ тестовый, оплата не списывается.",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div className="container-app pt-8 lg:pt-10">
      <Breadcrumbs
        items={[{ href: "/cart", label: "Корзина" }, { label: "Оформление заказа" }]}
      />
      <p className="eyebrow mb-2">Демонстрационный режим</p>
      <h1 className="h-display mb-8 text-[clamp(1.8rem,4.5vw,2.9rem)]">Оформление заказа</h1>
      <CheckoutView />
    </div>
  );
}
