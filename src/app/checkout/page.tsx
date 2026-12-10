import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getCurrentUser } from "@/lib/auth";
import { CheckoutView } from "@/components/CheckoutView";

export const metadata: Metadata = {
  title: "Оформление заказа",
  description: "Оформление заказа CAESAR FURNITURE: доставка, самовывоз, подъём и сборка.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  return (
    <div className="container-app pt-8 lg:pt-10">
      <Breadcrumbs
        items={[{ href: "/cart", label: "Корзина" }, { label: "Оформление заказа" }]}
      />
      <p className="eyebrow mb-2">Оформление заказа</p>
      <h1 className="h-display mb-8 text-[clamp(1.8rem,4.5vw,2.9rem)]">Оформление заказа</h1>
      <CheckoutView profile={user ? { fullName: user.fullName, phone: user.phone, email: user.email, city: user.city, address: user.address } : null} />
    </div>
  );
}
