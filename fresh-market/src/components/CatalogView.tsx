'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Candy, Croissant, CookingPot, Fish, GlassWater, Leaf, Milk } from 'lucide-react';
import type { Product } from '@/lib/types';
import ProductCard from './ProductCard';

const categoryIcons = [Leaf, Milk, Croissant, CookingPot, GlassWater, Candy, Fish];
function CategoryMark({ index }: { index: number }) {
  const Icon = categoryIcons[index % categoryIcons.length] ?? Leaf;
  return <Icon size={17} strokeWidth={1.8} aria-hidden="true" />;
}

export default function CatalogView({ products, categories, initialQuery = '', initialCategory = '' }: { products: Product[]; categories: { slug: string; name: string }[]; initialQuery?: string; initialCategory?: string }) {
  const [q, setQ] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState('featured');
  const router = useRouter();
  const results = useMemo(() => {
    let rows = products.filter(p => (!category || p.categoryId === `cat-${category}`) && (!q || `${p.name} ${p.description}`.toLowerCase().includes(q.toLowerCase())));
    if (sort === 'price-asc') rows = [...rows].sort((a, b) => a.priceKopecks - b.priceKopecks);
    if (sort === 'price-desc') rows = [...rows].sort((a, b) => b.priceKopecks - a.priceKopecks);
    if (sort === 'stock') rows = [...rows].sort((a, b) => b.stockMilli - a.stockMilli);
    return rows;
  }, [products, category, q, sort]);
  const change = (nextQ: string, nextCat: string) => {
    const params = new URLSearchParams();
    if (nextQ) params.set('q', nextQ);
    if (nextCat) params.set('category', nextCat);
    router.replace(`/catalog${params.size ? `?${params}` : ''}`, { scroll: false });
  };
  return <div className="catalog-layout">
    <aside className="catalog-sidebar"><h3>Категории</h3><div className="category-list">
      <Link href="/catalog" className={!category ? 'active' : ''} onClick={() => { setCategory(''); change(q, ''); }}><span className="category-list-mark"><Leaf size={17} aria-hidden="true" /></span>Все продукты</Link>
      {categories.map((c, index) => <Link key={c.slug} href={`/catalog?category=${c.slug}`} className={category === c.slug ? 'active' : ''} onClick={e => { e.preventDefault(); setCategory(c.slug); change(q, c.slug); }}><span className="category-list-mark"><CategoryMark index={index} /></span>{c.name}</Link>)}
    </div></aside>
    <div className="catalog-content">
      <div className="catalog-toolbar"><p>Найдено: <b>{results.length}</b> продуктов</p><div className="catalog-controls"><input value={q} onChange={e => { setQ(e.target.value); change(e.target.value, category); }} placeholder="Поиск по каталогу" aria-label="Поиск по каталогу"/><select value={sort} onChange={e => setSort(e.target.value)} aria-label="Сортировка"><option value="featured">По названию</option><option value="price-asc">Сначала дешевле</option><option value="price-desc">Сначала дороже</option><option value="stock">Сначала в наличии</option></select></div></div>
      {results.length ? <div className="product-grid">{results.map(p => <ProductCard key={p.id} product={p} />)}</div> : <div className="empty-state"><span className="empty-mark"><Leaf size={28} aria-hidden="true" /></span><h3>Пока ничего не нашли</h3><p>Измени запрос или сбрось выбранную категорию.</p><button className="button-secondary" onClick={() => { setQ(''); setCategory(''); change('', ''); }}>Сбросить фильтры</button></div>}
    </div>
  </div>;
}
