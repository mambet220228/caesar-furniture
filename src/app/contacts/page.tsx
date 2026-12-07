import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { DemoBanner, InfoSection, PageHeader } from "@/components/Static";
import { NewsletterForm } from "@/components/NewsletterForm";

export const metadata: Metadata = {
  title: "Контакты",
  description: "Демонстрационные контакты CAESAR FURNITURE.",
};

export default function ContactsPage() {
  return (
    <div className="container-app pt-8 lg:pt-10">
      <Breadcrumbs items={[{ label: "Контакты" }]} />
      <PageHeader
        eyebrow="На связи"
        title="Контакты"
        description="Мы отвечаем на вопросы о габаритах, отделках, доставке и возвратах. Сейчас все контакты — демонстрационные."
      />
      <DemoBanner>
        Контакты ниже — пример оформления раздела. Настоящий телефон, почта и адрес появятся при
        запуске магазина. Форма подписки работает, но письма в демо-режиме не отправляются.
      </DemoBanner>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: Mail,
            title: "Почта",
            main: "hello@caesarshop.example",
            note: "Отвечаем в течение рабочего дня (демо)",
          },
          {
            icon: Phone,
            title: "Телефон",
            main: "+7 (000) 000-00-00",
            note: "Демонстрационный номер",
          },
          {
            icon: MapPin,
            title: "Шоурум",
            main: "Демо-шоурум",
            note: "Адрес появится при запуске",
          },
          {
            icon: Clock,
            title: "График",
            main: "Пн–Вс, 10:00–21:00",
            note: "Демонстрационное расписание",
          },
        ].map((c) => (
          <div key={c.title} className="card p-5">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/30 bg-gold/8 text-gold">
              <c.icon className="h-5 w-5" aria-hidden />
            </span>
            <h2 className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-mute">
              {c.title}
            </h2>
            <p className="mt-1.5 text-[0.95rem] font-semibold text-bone">{c.main}</p>
            <p className="mt-1 text-xs leading-relaxed text-mute">{c.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-4 lg:grid-cols-2">
        <InfoSection title="Быстрые вопросы">
          <dl className="space-y-4">
            {[
              {
                q: "Как проверить габариты?",
                a: "Откройте схему в карточке товара: она сравнивает изделие с ростом человека и дверным проёмом 80 × 200 см. Функция «Примерить в комнате» помогает оценить масштаб визуально.",
              },
              {
                q: "Это настоящий магазин?",
                a: "Нет. Это демонстрационный проект: заказы тестовые, оплата не списывается.",
              },
              {
                q: "Можно ли вернуть товар?",
                a: "В демонстрационных условиях — да, в течение 14 дней. Подробности на странице «Возврат и обмен».",
              },
            ].map((f, i) => (
              <div key={i}>
                <dt className="font-semibold text-bone">{f.q}</dt>
                <dd className="mt-1">{f.a}</dd>
              </div>
            ))}
          </dl>
        </InfoSection>

        <InfoSection title="Подписка на новости">
          <p>
            Оставьте почту — расскажем, когда демонстрация станет настоящим магазином, и пришлём
            подборки новых коллекций мебели.
          </p>
          <div className="mt-5">
            <NewsletterForm />
          </div>
        </InfoSection>
      </div>
    </div>
  );
}
