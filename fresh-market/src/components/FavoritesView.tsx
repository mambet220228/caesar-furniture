'use client';
import Link from 'next/link';
import { useStore } from './store-context';
import ProductCard from './ProductCard';
import type { Product } from '@/lib/types';
export default function FavoritesView({products}:{products:Product[]}){const {favorites,ready}=useStore();const list=products.filter(p=>favorites.includes(p.id));if(!ready)return <div className="empty-state">Загружаем…</div>;return list.length?<div className="product-grid favorites-grid">{list.map(p=><ProductCard key={p.id} product={p}/>)}</div>:<div className="empty-state"><div style={{fontSize:40}}>♡</div><h2>Пока нет избранного</h2><p>Отмечай сердечком то, к чему захочешь вернуться.</p><Link className="button-primary" href="/catalog">Открыть каталог</Link></div>}
