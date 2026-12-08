/* eslint-disable @next/next/no-img-element -- local static assets keep the offline bundle simple */
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { InfoSection, PageHeader } from "@/components/Static";
import { Reveal } from "@/components/Reveal";
import { COMPANY } from "@/lib/company";

export const metadata: Metadata = {
  title: "О бренде",
  description:
    "CAESAR FURNITURE — дизайнерская мебель в эстетике чёрного камня, тёплого золота и честных материалов.",
};

export default function AboutPage() {
  return (
    <div className="container-app pt-8 lg:pt-10">
      <Breadcrumbs items={[{ label: "О бренде" }]} />
      <PageHeader
        eyebrow="CAESAR FURNITURE"
        title="Мебель, которая держит пространство"
        description="Мы соединяем скульптурные формы и понятные материалы. Без кричащих логотипов, случайных деталей и обещаний, которые нечем подтвердить."
      />

      <div className="grid items-center gap-10 lg:grid-cols-2">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-line/70">
            <img
              src="/images/rooms/living-room.jpg"
              alt="Светлый минималистичный интерьер гостиной с тёплым деревянным полом"
              loading="lazy"
              decoding="async"
              className="aspect-[4/3] w-full object-cover"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-void/75 via-transparent to-transparent"
            />
            <p className="absolute bottom-5 left-5 font-display text-lg font-bold text-bone">
              Спокойная архитектура повседневного пространства
            </p>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <div className="space-y-5 text-[0.95rem] leading-relaxed text-mute">
            <p>
              CAESAR FURNITURE начался с простой мысли: мебель должна выглядеть цельно и при этом
              быть удобной каждый день. Мы оставляем в модели только то, что отвечает за форму,
              опору, посадку или хранение.
            </p>
            <p>
              Римская тема для нас — язык пропорций и деталей: монограмма CS, лавровая ветвь,
              строгая композиция и тёплые металлические акценты. Не костюм и не декоративный штамп,
              а способ придать интерьеру собранность.
            </p>
            <p>
              Палитра бренда — чёрный камень с тонкими золотыми жилами. Она переходит из интерьера
              в тактильные материалы, фурнитуру и цифровой магазин.
            </p>
            <Link href="/catalog" className="btn btn-gold mt-2">
              Смотреть каталог
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </Reveal>
      </div>

      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <InfoSection title="Маленькие серии">
          <p>
            Мы не гонимся за объёмом: каждая коллекция — ограниченный набор моделей, которые легко
            сочетать между собой. Без придуманных цифр «тысяч клиентов» — судите по формам и материалам.
          </p>
        </InfoSection>
        <InfoSection title="Честные карточки">
          <p>
            В каждой карточке — габариты, состав материалов, правила ухода, варианты отделки и
            галерея изображений. Схема сравнивает изделие с человеком и дверным проёмом, помогая
            оценить масштаб до покупки.
          </p>
        </InfoSection>
        <InfoSection title="Уважение к покупателю">
          <p>
            Без манипулятивных таймеров и фальшивого дефицита. Стоимость подъёма и сборки видна
            заранее, условия доставки описаны человеческим языком.
          </p>
        </InfoSection>
      </div>

      <section className="mt-14 grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr]" aria-labelledby="contact-title">
        <Reveal>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-3xl border border-gold/25 bg-gradient-to-br from-lift via-stone to-void">
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(200,164,93,0.2),transparent_55%)]" />
            <div className="absolute inset-0 grid place-items-center">
              <span className="font-display text-[clamp(4rem,12vw,7rem)] font-bold tracking-[0.08em] text-gold/80">ЯГ</span>
            </div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-void via-void/80 to-transparent p-6">
              <p className="font-display text-xl font-bold text-bone">{COMPANY.contact.fullName}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-gold">{COMPANY.contact.role}</p>
            </div>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <p className="eyebrow mb-3">Контакное лицо</p>
          <h2 id="contact-title" className="h-display text-3xl">Мебель начинается с уважения к пространству</h2>
          <div className="mt-5 space-y-4 text-[0.95rem] leading-relaxed text-mute">
            <p>
              CAESAR FURNITURE — мебельный бренд и шоурум в Мытищах. Мы уделяем внимание пропорциям,
              тактильным материалам и людям, которые будут пользоваться мебелью каждый день.
            </p>
            <p>
              {COMPANY.contact.fullName} — {COMPANY.contact.role.toLowerCase()}. Помогает с выбором
              моделей и отделок, рассказывает о материалах и согласует удобное время визита.
            </p>
            <p>
              Наша задача — не продавать один предмет, а помочь построить пространство, в котором
              удобно жить, принимать гостей и возвращаться домой.
            </p>
          </div>
        </Reveal>
      </section>

    </div>
  );
}
