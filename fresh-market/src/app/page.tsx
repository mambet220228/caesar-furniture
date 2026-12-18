import Image from 'next/image';
import Link from 'next/link';
import { Candy, Cherry, Citrus, CookingPot, Croissant, Fish, GlassWater, Leaf, ListChecks, Milk, PackageCheck, ShoppingBasket } from 'lucide-react';
import { getCategories, getProducts } from '@/lib/catalog';
import ProductCard from '@/components/ProductCard';
import SectionTitle from '@/components/SectionTitle';
export const dynamic = 'force-dynamic';
const categoryIcons = [Leaf, Milk, Croissant, CookingPot, GlassWater, Candy, Fish];
export default function Home() {
  const cats = getCategories();
  const products = getProducts();
  const picks = products.slice(0, 8);
  return <>
    <section className="hero wrap"><div className="hero-grid">
      <div className="hero-copy"><span className="eyebrow">Лавка на каждый день</span><h1>Вкусно — <em>это рядом.</em></h1><p>Сезонные овощи, любимая выпечка и продукты, которые хочется поставить на стол сегодня.</p><div className="hero-buttons"><Link href="/catalog" className="button-primary">В каталог <span>↗</span></Link><Link href="/delivery" className="button-secondary">Как привезём</Link></div><div className="hero-note">Выбираем бережно · упаковываем аккуратно</div></div>
      <div className="hero-image"><Image src="/images/market-hero.jpg" alt="Свежие овощи, фрукты и хлеб на кухонном столе" fill priority sizes="(max-width:760px) 100vw, 55vw" unoptimized/><div className="image-stamp">ХОРОШЕЕ<br/>РЯДОМ<br/><Leaf size={18} aria-hidden="true"/></div></div>
    </div><div className="trust-row"><span><b><Leaf size={15} aria-hidden="true"/></b> продукты на каждый день</span><span><b><ListChecks size={15} aria-hidden="true"/></b> честный состав корзины</span><span><b><PackageCheck size={15} aria-hidden="true"/></b> всё понятно до заказа</span></div></section>
    <section className="section wrap"><SectionTitle eyebrow="С чего начнём?" title="Найти своё"/><div className="category-strip">{cats.map((c, i) => { const Icon = categoryIcons[i % categoryIcons.length] ?? Leaf; return <Link className="category-tile" key={c.id} href={`/catalog?category=${c.slug}`}><span className="category-icon"><Icon size={25} strokeWidth={1.7} aria-hidden="true"/></span><span><b>{c.name}</b><small>Выбрать продукты ↗</small></span></Link>; })}</div></section>
    <section className="section wrap"><SectionTitle eyebrow="Собрали для вас" title="Хорошее сегодня" href="/catalog" label="Весь каталог"/><div className="product-grid">{picks.map(p => <ProductCard key={p.id} product={p}/>)}</div></section>
    <section className="section wrap"><div className="promo-band"><div className="promo-band-copy"><span className="eyebrow">Вкусные поводы</span><h2>Маленькая радость — в каждой корзине.</h2><p>Загляни в подборку предложений недели. Все условия видны до оформления.</p><Link className="button-primary" href="/promotions">Смотреть акции <span>↗</span></Link></div><div className="promo-orbit" aria-hidden="true"><Citrus className="promo-fruit promo-fruit-one"/><Cherry className="promo-fruit promo-fruit-two"/></div></div></section>
    <section className="section wrap"><div className="value-row"><div className="value-item"><span className="value-icon"><Leaf size={19} aria-hidden="true"/></span><div><b>Выбираем внимательно</b><p>Демонстрационный каталог показывает понятные цены и единицы продажи.</p></div></div><div className="value-item"><span className="value-icon"><ShoppingBasket size={19} aria-hidden="true"/></span><div><b>Корзина без сюрпризов</b><p>Стоимость пересчитывается на сервере перед сохранением заказа.</p></div></div><div className="value-item"><span className="value-icon"><PackageCheck size={19} aria-hidden="true"/></span><div><b>Остатки связаны с заказом</b><p>Тестовый заказ обновляет склад в локальной базе данных.</p></div></div></div></section>
  </>;
}
