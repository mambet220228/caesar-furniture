import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { InfoSection, Notice, PageHeader } from "@/components/Static";
import { COMPANY } from "@/lib/company";

export const metadata: Metadata = {
  title: "Возврат и обмен",
  description: "Условия возврата и обмена мебели CAESAR FURNITURE.",
};

export default function ReturnsPage() {
  return (
    <div className="container-app pt-8 lg:pt-10">
      <Breadcrumbs items={[{ label: "Возврат и обмен" }]} />
      <PageHeader
        eyebrow="Покупателям"
        title="Возврат и обмен"
        description="Если модель или отделка не подошли, свяжитесь с нами: поможем оформить обмен или возврат в соответствии с условиями покупки."
      />
      <Notice>
        Перед отправкой мебели сохраните упаковку, комплектующие и документы. Актуальные условия по
        конкретному заказу менеджер уточнит по телефону {COMPANY.phones[0].display}.
      </Notice>

      <div className="grid gap-4 lg:grid-cols-2">
        <InfoSection title="Условия возврата">
          <ul className="space-y-2.5">
            {[
              "Мебель не была в использовании, сохранены товарный вид и упаковка.",
              "Нет следов сборки, царапин, пятен и механических повреждений.",
              "Комплектующие, фурнитура и документы находятся в наличии.",
              "Для начала процедуры назовите номер заказа по телефону или почте.",
            ].map((text) => (
              <li key={text} className="flex gap-3">
                <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden />
                <span>{text}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4">
            Срок и способ возврата зависят от состояния изделия и условий покупки. Менеджер
            согласует дату обратной доставки и порядок расчёта.
          </p>
        </InfoSection>

        <InfoSection title="Обмен модели или отделки">
          <p>
            Если модель или отделка не подошли, оформим обмен при наличии на складе. Возможность
            бесплатной пересылки согласуем индивидуально.
          </p>
          <ul className="mt-4 space-y-3">
            {[
              `Позвоните ${COMPANY.phones[0].display} или напишите на ${COMPANY.email}.`,
              "Назовите номер заказа и желаемую модель или отделку.",
              "Согласуйте дату обратной доставки и состояние упаковки.",
              "Получите замену или возврат денег в согласованный срок.",
            ].map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gold/40 text-xs font-bold text-gold-2">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </InfoSection>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <InfoSection title="Если обнаружен дефект">
          <p>
            При браке или ошибке комплектации мы организуем обратную доставку и поможем с заменой.
            Сфотографируйте повреждение и упаковку, затем свяжитесь с менеджером.
          </p>
        </InfoSection>
        <InfoSection title="Если передумали">
          <p>
            Возврат без дефектов возможен при сохранении товарного вида и комплектации. Стоимость
            обратной доставки согласуем до отправки изделия.
          </p>
        </InfoSection>
      </div>
    </div>
  );
}
