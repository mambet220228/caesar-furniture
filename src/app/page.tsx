/* eslint-disable @next/next/no-img-element -- local static assets keep the offline bundle simple */
import Link from "next/link";
import { ArrowRight, Gem, Home, RefreshCcw, Ruler, ShieldCheck, Truck } from "lucide-react";
import { Intro } from "@/components/Intro";
import { Reveal } from "@/components/Reveal";
import { ProductCard } from "@/components/ProductCard";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { NewsletterForm } from "@/components/NewsletterForm";
import { getCatalog } from "@/lib/catalog";
import { PROMOTIONS } from "@/lib/promotions";

const FEATURED_IDS = ["sofa-imperator", "armchair-avreliy", "table-ciceron", "floor-lamp-vesta"];

export default async function HomePage() {
  const { categories, products } = await getCatalog();
  const newest = [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);
  const featured = FEATURED_IDS.map((id) => products.find((p) => p.id === id)!).filter(Boolean);

  return (
    <>
      <Intro />

      {/* ------------------------------ HERO ------------------------------ */}
      <section className="relative overflow-hidden" aria-labelledby="hero-title">
        <div className="container-app grid items-center gap-10 pb-10 pt-10 lg:grid-cols-[1.1fr_1fr] lg:pb-16 lg:pt-16">
          <div className="relative z-10 order-2 lg:order-1">
            <p className="eyebrow anim-rise">Дизайнерская мебель</p>
            <h1
              id="hero-title"
              className="h-display anim-rise d1 mt-4 text-[clamp(2.3rem,6.4vw,4.4rem)]"
            >
              Пространство с{" "}
              <span className="text-gold-2">характером</span>
            </h1>
            <p className="anim-rise d2 mt-5 max-w-md text-[0.98rem] leading-relaxed text-mute">
              CAESAR FURNITURE — мебель в палитре чёрного камня и тёплого золота. Выразительные
              формы, честные материалы и габариты, которые легко проверить перед покупкой.
            </p>
            <div className="anim-rise d3 mt-8 flex flex-wrap gap-3">
              <Link href="/catalog" className="btn btn-gold !px-7 !py-4">
                Смотреть каталог
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/catalog?new=1" className="btn btn-ghost !px-7 !py-4">
                Новая коллекция
              </Link>
            </div>
            <ul className="anim-rise d4 mt-9 flex flex-wrap gap-x-7 gap-y-3 text-[0.8rem] text-mute">
              <li className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-gold" aria-hidden />
                Доставка по России
              </li>
              <li className="flex items-center gap-2">
                <RefreshCcw className="h-4 w-4 text-gold" aria-hidden />
                Возврат 14 дней
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-gold" aria-hidden />
                Подъём и сборка
              </li>
            </ul>
          </div>

          <div className="relative order-1 lg:order-2">
            <div aria-hidden className="absolute left-1/2 top-1/2 aspect-square w-[118%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/10" />
            <div aria-hidden className="absolute left-1/2 top-1/2 aspect-square w-[92%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/15" />
            <figure className="caesar-art-shell relative isolate aspect-[4/3] overflow-hidden rounded-[2rem] border border-gold/40 bg-[#0a0a0b] shadow-[0_32px_100px_rgba(0,0,0,0.72)]" aria-labelledby="caesar-art-title">
              <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(194,151,79,0.24),transparent_58%)]" />
              <div aria-hidden className="absolute inset-0 bg-[url('/images/black-stone-gold.jpg')] bg-cover bg-center opacity-20 mix-blend-screen" />
              <div aria-hidden className="absolute inset-x-[10%] top-[8%] h-[78%] rounded-full border border-gold/20 shadow-[0_0_45px_rgba(208,169,94,0.08)]" />
              <div className="caesar-relief-stage" aria-label="Псевдообъёмный бюст Цезаря из чёрного мрамора с золотыми прожилками" role="img">
                <div aria-hidden className="caesar-relief-extrusion" />
                <img src="/images/caesar-black-marble.jpg" alt="" width={1200} height={900} fetchPriority="high" decoding="async" className="caesar-relief-image" />
                <div aria-hidden className="caesar-relief-sheen" />
              </div>
              <figcaption id="caesar-art-title" className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 rounded-2xl border border-gold/35 bg-[#09090a]/90 px-4 py-3 shadow-2xl backdrop-blur-md">
                <span>
                  <span className="block text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-gold">CAESAR · ЧЁРНЫЙ КАМЕНЬ</span>
                  <span className="mt-1 block font-display text-lg font-bold text-bone">Форма, неподвластная времени.</span>
                </span>
                <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold/35 text-sm font-semibold text-gold">IV</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* ------------------------------ КАТЕГОРИИ ------------------------------ */}
      <section className="container-app mt-6 lg:mt-12" aria-labelledby="sec-cats">
        <Reveal>
          <div className="flex items-end justify-between gap-4">
            <h2 id="sec-cats" className="h-display text-[clamp(1.5rem,3.4vw,2.1rem)]">
              Категории
            </h2>
            <Link
              href="/catalog"
              className="hidden items-center gap-1.5 text-sm font-medium text-mute transition hover:text-gold-2 sm:inline-flex"
            >
              Весь каталог
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </Reveal>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
          {categories.map((c, i) => (
            <Reveal key={c.id} delay={i * 70}>
              <Link
                href={`/catalog/${c.id}`}
                className="group relative block overflow-hidden rounded-2xl border border-line/70 bg-gradient-to-b from-lift to-stone"
              >
                <img
                  src={c.image}
                  alt={c.name}
                  loading={i < 2 ? "eager" : "lazy"}
                  decoding="async"
                  className="aspect-[4/5] w-full object-contain p-5 transition duration-500 ease-out group-hover:scale-[1.06]"
                />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-t from-void/95 via-void/20 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <p className="font-display text-[1.02rem] font-bold leading-tight text-bone">{c.short}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-mute">
                    {products.filter((product) => product.category === c.id).length} поз.
                    <ArrowRight
                      className="h-3.5 w-3.5 text-gold opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100"
                      aria-hidden
                    />
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------ НОВАЯ КОЛЛЕКЦИЯ ------------------------------ */}
      <section className="container-app mt-16 lg:mt-24" aria-labelledby="sec-new">
        <Reveal>
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-2">Только что поступило</p>
              <h2 id="sec-new" className="h-display text-[clamp(1.5rem,3.4vw,2.1rem)]">
                Новая коллекция
              </h2>
            </div>
            <Link
              href="/catalog?new=1"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-mute transition hover:text-gold-2"
            >
              Все новинки
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </Reveal>
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 lg:grid-cols-4">
          {newest.map((p, i) => (
            <Reveal key={p.id} delay={i * 70}>
              <ProductCard product={p} priority />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------ АКЦИИ ------------------------------ */}
      <section className="container-app mt-16 lg:mt-24" aria-labelledby="sec-promo">
        <Reveal>
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-2">Выгодные условия</p>
              <h2 id="sec-promo" className="h-display text-[clamp(1.5rem,3.4vw,2.1rem)]">
                Акции месяца
              </h2>
            </div>
            <Link
              href="/promotions"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-mute transition hover:text-gold-2"
            >
              Все акции
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </Reveal>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {PROMOTIONS.filter((promo) => promo.active).map((promo, i) => (
            <Reveal key={promo.id} delay={i * 70}>
              <article className="card flex h-full flex-col p-6">
                <span className="w-fit rounded-full bg-gold px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-void">
                  {promo.badge}
                </span>
                <h3 className="mt-5 font-display text-xl font-bold leading-tight text-bone">{promo.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-mute">{promo.description}</p>
                <p className="mt-4 text-xs font-semibold text-gold-2">{promo.discountLabel}</p>
                <Link
                  href="/promotions"
                  className="mt-auto inline-flex items-center gap-1.5 pt-5 text-xs font-semibold uppercase tracking-[0.12em] text-gold transition hover:text-gold-2"
                >
                  Условия акции
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------ ХАРАКТЕР БРЕНДА ------------------------------ */}
      <section className="container-app mt-16 lg:mt-24" aria-labelledby="sec-values">
        <Reveal>
          <div className="card grid gap-8 p-7 sm:grid-cols-2 sm:p-10 lg:grid-cols-4">
            {[
              {
                icon: Home,
                title: "Честные материалы",
                text: "Массив дерева, металл и ткани с понятным составом — без имитаций в описании.",
              },
              {
                icon: Ruler,
                title: "Габариты в масштабе",
                text: "Сравниваем мебель с ростом человека и дверным проёмом до оформления заказа.",
              },
              {
                icon: Gem,
                title: "Детали с золотом",
                text: "Латунь, тёплый свет и спокойные акценты — деликатно, без кричащего блеска.",
              },
              {
                icon: ShieldCheck,
                title: "Прозрачные условия",
                text: "Стоимость подъёма и сборки видна заранее. Никаких скрытых доплат.",
              },
            ].map((v) => (
              <div key={v.title}>
                <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/30 bg-gold/8 text-gold">
                  <v.icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-bone">{v.title}</h3>
                <p className="mt-1.5 text-[0.85rem] leading-relaxed text-mute">{v.text}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ------------------------------ ВЫБОР CS ------------------------------ */}
      <section className="container-app mt-16 lg:mt-24" aria-labelledby="sec-featured">
        <Reveal>
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-2">Собрали за вас</p>
              <h2 id="sec-featured" className="h-display text-[clamp(1.5rem,3.4vw,2.1rem)]">
                Основа интерьера
              </h2>
            </div>
            <Link
              href="/catalog"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-mute transition hover:text-gold-2"
            >
              Весь каталог
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </Reveal>
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 lg:grid-cols-4">
          {featured.map((p, i) => (
            <Reveal key={p.id} delay={i * 70}>
              <ProductCard product={p} />
            </Reveal>
          ))}
        </div>
      </section>

      <div className="container-app">
        <RecentlyViewed />
      </div>

      {/* ------------------------------ ПОДПИСКА ------------------------------ */}
      <section className="container-app mt-20" aria-labelledby="sec-news">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-gold/25 px-6 py-12 text-center sm:px-12">
            <div
              aria-hidden
              className="absolute inset-0 opacity-70"
              style={{
                background:
                  "radial-gradient(circle at 20% 20%, rgba(200,164,93,0.18), transparent 35%), radial-gradient(circle at 80% 70%, rgba(200,164,93,0.1), transparent 32%), linear-gradient(135deg, #151518, #0b0b0d)",
              }}
            />
            <div className="relative">
              <p className="eyebrow mb-3">Письма CAESAR FURNITURE</p>
              <h2 id="sec-news" className="h-display text-[clamp(1.5rem,3.4vw,2.1rem)]">
                Первыми узнавать о новых коллекциях
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-mute">
                Раз в пару недель: новые модели, материалы и идеи для пространства. Без спама.
              </p>
              <div className="mx-auto mt-6 max-w-md text-left">
                <NewsletterForm />
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
