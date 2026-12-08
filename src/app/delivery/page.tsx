import type { Metadata } from "next";
import Link from "next/link";
import { CreditCard, MapPin, PackageCheck, Truck, Wrench } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { InfoSection, Notice, PageHeader } from "@/components/Static";
import { formatKopecks } from "@/lib/money";
import { COMPANY } from "@/lib/company";
import {
  ASSEMBLY_RATE,
  COURIER_COST_KOPECKS,
  FREE_LIFT_THRESHOLD,
  FREE_SHIPPING_THRESHOLD,
  LIFT_COST_PER_ITEM_KOPECKS,
} from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Доставка и оплата",
  description: "Доставка мебели CAESAR FURNITURE, подъём на этаж, сборка, самовывоз и оплата.",
};

export default function DeliveryPage() {
  return (
    <div className="container-app pt-8 lg:pt-10">
      <Breadcrumbs items={[{ label: "Доставка и оплата" }]} />
      <PageHeader
        eyebrow="Покупателям"
        title="Доставка, подъём и сборка"
        description="Доставим мебель по России, поднимем на этаж и соберём её в удобное время. Самовывоз из шоурума в Мытищах — бесплатно."
      />
      <Notice />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            icon: Truck,
            title: "Курьер по России",
            price: `${formatKopecks(COURIER_COST_KOPECKS)} · бесплатно от ${formatKopecks(FREE_SHIPPING_THRESHOLD)}`,
            text: "Ориентировочные сроки: 3–7 дней по Москве, 7–14 дней по России. Перед доставкой согласуем габариты подъезда, лифта и удобное время.",
          },
          {
            icon: MapPin,
            title: "Самовывоз",
            price: "Бесплатно",
            text: `Самовывоз из шоурума CAESAR FURNITURE: ${COMPANY.address}. ${COMPANY.hours}.`,
          },
          {
            icon: CreditCard,
            title: "Оплата",
            price: "При получении",
            text: "Наличные или карта при вручении заказа. Онлайн-оплата пока не подключена, поэтому деньги на сайте не списываются.",
          },
        ].map((c) => (
          <div key={c.title} className="card p-6">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/30 bg-gold/8 text-gold">
              <c.icon className="h-5 w-5" aria-hidden />
            </span>
            <h2 className="mt-4 font-display text-lg font-bold text-bone">{c.title}</h2>
            <p className="mt-1 text-sm font-semibold text-gold-2">{c.price}</p>
            <p className="mt-2 text-sm leading-relaxed text-mute">{c.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <InfoSection title="Подъём на этаж">
          <p className="flex items-center gap-2 text-gold-2">
            <Truck className="h-4 w-4" aria-hidden />
            {formatKopecks(LIFT_COST_PER_ITEM_KOPECKS)} за изделие · бесплатно от {formatKopecks(FREE_LIFT_THRESHOLD)}
          </p>
          <p className="mt-3">
            Услуга добавляется в оформлении заказа при курьерской доставке. В стоимость входит
            перенос от подъезда до помещения на согласованном этаже. Перестановка мебели и подъём
            без лифта требуют отдельного расчёта.
          </p>
        </InfoSection>
        <InfoSection title="Сборка мебели">
          <p className="flex items-center gap-2 text-gold-2">
            <Wrench className="h-4 w-4" aria-hidden />
            {Math.round(ASSEMBLY_RATE * 100)}% от стоимости товаров после скидки
          </p>
          <p className="mt-3">
            Сборка корпуса, установка ножек и фурнитуры, проверка комплектации и устойчивости.
            Упаковка остаётся у покупателя. Услуга доступна и при самовывозе.
          </p>
        </InfoSection>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <InfoSection title="Как проходит заказ">
          <ol className="space-y-3">
            {[
              "Вы выбираете модель, отделку и дополнительные услуги на сайте.",
              "Менеджер подтверждает заказ и уточняет доступность подъезда, лифта и места установки.",
              "Мебель передаётся в доставку с защитной упаковкой.",
              "Вы проверяете комплектацию, при необходимости выполняется подъём и сборка.",
            ].map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gold/40 text-xs font-bold text-gold-2">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </InfoSection>
        <InfoSection title="Проверка габаритов">
          <p>
            Откройте схему в карточке товара: она сравнивает ширину, глубину и высоту с ростом
            человека и дверным проёмом 80 × 200 см. Это помогает оценить масштаб, но не заменяет
            измерения помещения и проёмов.
          </p>
          <p className="mt-3">
            Если изделие не помещается в проём, уточните возможность разборки, снятия ножек или
            подъёда по лестнице. При возврате или обмене сохраните упаковку и комплектующие.
          </p>
          <p className="mt-3 flex items-center gap-2 text-bone/80">
            <PackageCheck className="h-4 w-4 text-gold" aria-hidden />
            Проверяйте товар до подписания документов.
          </p>
          <Link href="/returns" className="mt-4 inline-block font-medium text-gold-2 underline underline-offset-2">
            Условия возврата и обмена
          </Link>
        </InfoSection>
      </div>
    </div>
  );
}
