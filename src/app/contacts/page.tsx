import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { InfoSection, PageHeader } from "@/components/Static";
import { InteractiveMap } from "@/components/InteractiveMap";
import { RouteSchemes } from "@/components/RouteSchemes";
import { COMPANY } from "@/lib/company";

export const metadata: Metadata = {
  title: "Контакты",
  description: "CAESAR FURNITURE в Мытищах: адрес, карта, телефоны, почта и контактное лицо.",
};

export default function ContactsPage() {
  return (
    <div className="container-app pt-8 lg:pt-10">
      <Breadcrumbs items={[{ label: "Контакты" }]} />
      <PageHeader
        eyebrow="Приезжайте в гости"
        title="Контакты и шоурум"
        description="CAESAR FURNITURE находится в Мытищах. Мы на связи круглосуточно, помогаем с выбором отделок, расчётом доставки и сборкой мебели."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/30 bg-gold/8 text-gold">
            <MapPin className="h-5 w-5" aria-hidden />
          </span>
          <h2 className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-mute">Адрес</h2>
          <p className="mt-1.5 text-[0.95rem] font-semibold leading-relaxed text-bone">{COMPANY.address}</p>
          <p className="mt-1 text-xs text-mute">{COMPANY.station}</p>
        </div>

        <div className="card p-5">
          <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/30 bg-gold/8 text-gold">
            <Phone className="h-5 w-5" aria-hidden />
          </span>
          <h2 className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-mute">Телефоны</h2>
          <div className="mt-1.5 space-y-1 text-[0.95rem] font-semibold text-bone">
            {COMPANY.phones.map((phone) => (
              <a key={phone.href} href={`tel:${phone.href}`} className="block transition hover:text-gold-2">
                {phone.display}
              </a>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/30 bg-gold/8 text-gold">
            <Mail className="h-5 w-5" aria-hidden />
          </span>
          <h2 className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-mute">Почта</h2>
          <a
            href={`mailto:${COMPANY.email}`}
            className="mt-1.5 block break-all text-[0.95rem] font-semibold text-bone transition hover:text-gold-2"
          >
            {COMPANY.email}
          </a>
          <p className="mt-1 text-xs text-mute">Ответим в течение рабочего дня</p>
        </div>

        <div className="card p-5">
          <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/30 bg-gold/8 text-gold">
            <Clock className="h-5 w-5" aria-hidden />
          </span>
          <h2 className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-mute">График</h2>
          <p className="mt-1.5 text-[0.95rem] font-semibold leading-relaxed text-bone">{COMPANY.hours}</p>
          <p className="mt-1 text-xs text-mute">Без выходных</p>
        </div>
      </div>

      <section className="mt-8" aria-labelledby="map-title">
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow mb-2">Мы на карте</p>
            <h2 id="map-title" className="h-display text-2xl">Шоурум CAESAR FURNITURE</h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-mute">
            Золотая метка — наш шоурум. Нажмите в любом месте карты, чтобы отметить адрес доставки. Без интернета доступна локальная схема района.
          </p>
        </div>
        <InteractiveMap />
      </section>

      <section className="mt-10" aria-labelledby="routes-title">
        <p className="eyebrow mb-2">Как добраться</p>
        <h2 id="routes-title" className="h-display mb-5 text-2xl">От станции и на автомобиле</h2>
        <RouteSchemes />
      </section>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <InfoSection title="Контактное лицо">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-gold/30 bg-gold/8 text-gold">
              <UserRound className="h-6 w-6" aria-hidden />
            </span>
            <div>
              <p className="font-display text-xl font-bold text-bone">{COMPANY.contact.fullName}</p>
              <p className="mt-1 text-sm text-gold-2">{COMPANY.contact.role}</p>
              <p className="mt-3 text-sm leading-relaxed text-mute">
                Поможет выбрать модель и отделку, рассчитает доставку, подъём и сборку, согласует удобное время визита.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {COMPANY.phones.map((phone) => (
                  <a key={phone.href} href={`tel:${phone.href}`} className="btn btn-ghost !min-h-10 !px-4 !text-[0.62rem]">
                    <Phone className="h-3.5 w-3.5 text-gold" aria-hidden />
                    {phone.display}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </InfoSection>

        <InfoSection title="Перед визитом">
          <ul className="space-y-3 text-sm">
            <li>— Лучше заранее позвонить: мы подготовим нужные образцы тканей и отделок.</li>
            <li>— Можно приехать с размерами своей комнаты — поможем проверить компоновку.</li>
            <li>— Для заказа мебели в кредит или рассрочку уточните условия у консьержа.</li>
            <li>— Самовывоз из шоурума бесплатный, подъём и сборка рассчитываются отдельно.</li>
          </ul>
        </InfoSection>
      </div>
    </div>
  );
}
