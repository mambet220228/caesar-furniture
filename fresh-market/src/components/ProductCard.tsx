'use client';
import Link from 'next/link';
import { Heart, Plus, Check } from 'lucide-react';
import type { Product } from '@/lib/types';
import { rubles } from '@/lib/types';
import { useStore } from './store-context';
import ProductArtwork from './ProductArtwork';
export default function ProductCard({ product }: { product: Product }) {
 const { add, favorites, toggleFavorite }=useStore(); const fav=favorites.includes(product.id);
 return <article className="product-card"><div className="product-image-wrap"><Link href={`/products/${product.slug}`} aria-label={`Открыть ${product.name}`}><ProductArtwork emoji={product.emoji} color={product.color}/></Link>{product.badge&&<span className={`product-badge ${product.badge.startsWith('−')?'sale':''}`}>{product.badge}</span>}<button className={`favorite-btn ${fav?'is-favorite':''}`} aria-label={fav?'Убрать из избранного':'В избранное'} onClick={()=>toggleFavorite(product.id)}><Heart size={18} fill={fav?'currentColor':'none'}/></button></div><div className="product-meta"><span>{product.unit}</span>{product.stockMilli<=0&&<span className="out-label">Нет в наличии</span>}</div><Link href={`/products/${product.slug}`} className="product-title">{product.name}</Link><p className="product-description">{product.description}</p><div className="product-buy"><div className="price">{rubles(product.priceKopecks)}<small>/{product.unit.replace('за ','')}</small>{product.compareAtKopecks&&<del className="old-price">{rubles(product.compareAtKopecks)}</del>}</div><button className="add-btn" disabled={product.stockMilli<=0} aria-label={`Добавить ${product.name} в корзину`} onClick={()=>add(product)}><Plus size={17}/><span>В корзину</span></button></div></article>
}
