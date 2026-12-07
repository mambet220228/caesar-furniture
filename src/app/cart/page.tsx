import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CartView } from "@/components/CartView";

export const metadata: Metadata = {
  title: "Корзина",
  description: "Ваша корзина CAESAR FURNITURE.",
};

export default function CartPage() {
  return (
    <div className="container-app pt-8 lg:pt-10">
      <Breadcrumbs items={[{ label: "Корзина" }]} />
      <p className="eyebrow mb-2">CAESAR FURNITURE</p>
      <h1 className="h-display mb-8 text-[clamp(1.8rem,4.5vw,2.9rem)]">Корзина</h1>
      <CartView />
    </div>
  );
}
