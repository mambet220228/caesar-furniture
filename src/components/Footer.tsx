import Link from "next/link";
import { Info, Mail, MapPin, Phone } from "lucide-react";
import { Monogram } from "@/components/Monogram";
import { NewsletterForm } from "@/components/NewsletterForm";
import type { Category } from "@/lib/products";
import { COMPANY } from "@/lib/company";

export function Footer({ categories }: { categories: Category[] }) {
  return (
    <footer className="relative z-10 mt-24 border-t border-line/70 bg-void/80 backdrop-blur-sm">
      <div className="gold-hr" />
      <div className="container-app grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Link href="/" className="flex items-center gap-2.5" aria-label="CAESAR FURNITURE — на главную">
            <Monogram size={36} />
            <span className="leading-none">
              <span className="block font-display text-lg font-bold tracking-[0.18em]">CAESAR</span>
              <span className="mt-1 block text-[0.52rem] font-semibold tracking-[0.32em] text-gold">FURNITURE</span>
            </span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-mute">
            Дизайнерская мебель в палитре чёрного камня и тёплого золота. Выразительные формы — без лишнего шума.
          </p>
          <p className="mt-4 inline-flex items-start gap-2 rounded-lg border border-gold/25 bg-gold/5 px-3 py-2 text-xs leading-relaxed text-gold-2/90">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            Заказы и действия на сайте сохраняются локально в SQLite для учебной аналитики. Внешние счётчики не используются; онлайн-оплата пока не подключена.
          </p>
        </div>

        <nav aria-label="Каталог в подвале">
          <p className="label">Каталог</p>
          <ul className="space-y-2.5 text-sm">
            <li>
              <Link href="/catalog" className="text-bone/80 transition hover:text-gold-2">
                Все товары
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/catalog/${c.id}`} className="text-bone/80 transition hover:text-gold-2">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Покупателям в подвале">
          <p className="label">Покупателям</p>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/delivery" className="text-bone/80 transition hover:text-gold-2">Доставка и оплата</Link></li>
            <li><Link href="/promotions" className="text-bone/80 transition hover:text-gold-2">Акции</Link></li>
            <li><Link href="/returns" className="text-bone/80 transition hover:text-gold-2">Возврат и обмен</Link></li>
            <li><Link href="/favorites" className="text-bone/80 transition hover:text-gold-2">Избранное</Link></li>
            <li><Link href="/cart" className="text-bone/80 transition hover:text-gold-2">Корзина</Link></li>
            <li><Link href="/about" className="text-bone/80 transition hover:text-gold-2">О бренде</Link></li>
          </ul>
        </nav>

        <div>
          <p className="label">Контакты</p>
          <ul className="space-y-3 text-sm text-bone/80">
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-gold" aria-hidden />
              <a href={`mailto:${COMPANY.email}`} className="transition hover:text-gold-2">
                {COMPANY.email}
              </a>
            </li>
            {COMPANY.phones.map((phone) => (
              <li key={phone.href} className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-gold" aria-hidden />
                <a href={`tel:${phone.href}`} className="transition hover:text-gold-2">
                  {phone.display}
                </a>
              </li>
            ))}
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
              <span>{COMPANY.shortAddress}</span>
            </li>
            <li className="pl-6 text-xs text-mute">{COMPANY.hours}</li>
          </ul>
          <div className="mt-5">
            <p className="label">Новости бренда</p>
            <NewsletterForm compact />
          </div>
        </div>
      </div>

      <div className="border-t border-line/60">
        <div className="container-app flex flex-col items-center justify-between gap-2 py-5 text-xs text-mute sm:flex-row">
          <p>© 2026 CAESAR FURNITURE. Все права защищены.</p>
          <p>Мытищи · улица Щербакова, 5 · круглосуточно</p>
        </div>
      </div>
    </footer>
  );
}
