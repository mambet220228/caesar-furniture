import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Gift, Layers3, Truck } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PageHeader } from "@/components/Static";
import { PROMOTIONS } from "@/lib/promotions";

export const metadata: Metadata = {
  title: "Акции",
  description: "Акции и специальные предложения CAESAR FURNITURE в Мытищах.",
};

const ICONS = [Gift, Truck, Layers3];

export default function PromotionsPage() {
  return (
    <div className="container-app pt-8 lg:pt-10">
      <Breadcrumbs items={[{ label: "Акции" }]} />
      <PageHeader
        eyebrow="Особые условия"
        title="Акции CAESAR FURNITURE"
        description="Собрали предложения, с которыми проще собрать идеальную комнату. Условия прозрачны, а консьерж поможет рассчитать итоговую стоимость."
      />

      <div className="grid gap-4 md:grid-cols-3">
        {PROMOTIONS.filter((promo) => promo.active).map((promo, index) => {
          const Icon = ICONS[index % ICONS.length];
          return (
            <article key={promo.id} className="card flex flex-col p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-full border border-gold/30 bg-gold/8 text-gold">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="rounded-full bg-gold px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-void">
                  {promo.badge}
                </span>
              </div>
              <h2 className="mt-6 font-display text-2xl font-bold leading-tight text-bone">
                {promo.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-mute">{promo.description}</p>
              <div className="mt-5 rounded-xl border border-gold/25 bg-gold/5 p-3 text-xs font-semibold text-gold-2">
                {promo.discountLabel}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-mute">{promo.terms}</p>
              <Link
                href="/catalog"
                className="btn btn-ghost mt-auto !min-h-11 w-full !px-4 !text-[0.66rem] pt-4"
              >
                Выбрать мебель
                <ArrowRight className="h-4 w-4 text-gold" aria-hidden />
              </Link>
            </article>
          );
        })}
      </div>

      <div className="card mt-6 flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <p className="eyebrow mb-2">Нужен индивидуальный расчёт?</p>
          <p className="text-sm text-mute">
            Позвоните консьержу — подберём отделки, доставку, подъём и сборку под ваш заказ.
          </p>
        </div>
        <Link href="/contacts" className="btn btn-gold shrink-0 !px-6 !py-3.5">
          Связаться с нами
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
