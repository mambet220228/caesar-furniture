import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { DemoBanner, InfoSection, PageHeader } from "@/components/Static";

export const metadata: Metadata = {
  title: "Возврат и обмен",
  description: "Демонстрационные условия возврата и обмена мебели CAESAR FURNITURE.",
};

export default function ReturnsPage() {
  return (
    <div className="container-app pt-8 lg:pt-10">
      <Breadcrumbs items={[{ label: "Возврат и обмен" }]} />
      <PageHeader
        eyebrow="Покупателям"
        title="Возврат и обмен"
        description="14 дней на решение — без объяснения причин. Условия демонстрационные."
      />
      <DemoBanner />

      <div className="grid gap-4 lg:grid-cols-2">
        <InfoSection title="Условия возврата">
          <ul className="space-y-2.5">
            {[
              "14 календарных дней с момента получения заказа.",
              "Мебель не была в использовании, сохранены товарный вид и упаковка.",
              "Нет следов сборки, царапин, пятен и механических повреждений.",
              "Комплектующие, фурнитура и документы находятся в наличии.",
              "Чек или номер заказа достаточно назвать по телефону или почте.",
            ].map((t, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4">
            Деньги возвращаем тем же способом, которым была совершена оплата, — в демонстрационных
            условиях это до 10 рабочих дней.
          </p>
        </InfoSection>

        <InfoSection title="Обмен модели или отделки">
          <p>
            Если модель или отделка не подошли, оформим обмен при наличии на складе. Первая пересылка
            при обмене — за наш счёт (демо-условие).
          </p>
          <ul className="mt-4 space-y-3">
            {[
              "Напишите на hello@caesarshop.example или позвоните (контакты демонстрационные).",
              "Назовите номер заказа и желаемую модель или отделку.",
              "Согласуйте дату обратной доставки и состояние упаковки.",
              "Получите замену или возврат денег.",
            ].map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gold/40 text-xs font-bold text-gold-2">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </InfoSection>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <InfoSection title="Когда забираем сами">
          <p>
            В демо-условиях при браке или ошибке комплектации мы оплачиваем обратную доставку
            полностью и извиняемся скидкой на следующий заказ.
          </p>
        </InfoSection>
        <InfoSection title="Когда доставку оплачивает покупатель">
          <p>
            Возврат без дефектов (не подошёл цвет, масштаб, передумали) в демо-условиях отправляется
            за счёт покупателя, кроме первого обмена модели или отделки.
          </p>
        </InfoSection>
      </div>
    </div>
  );
}
