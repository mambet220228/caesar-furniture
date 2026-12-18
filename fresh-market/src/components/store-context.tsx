'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { CartLine, Product } from '@/lib/types';

type StoreValue = { cart: CartLine[]; favorites: string[]; add: (p: Product, qty?: number) => void; setQty: (id: string, qty: number) => void; remove: (id: string) => void; toggleFavorite: (id: string) => void; clear: () => void; ready: boolean };
const Ctx = createContext<StoreValue | null>(null);
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>([]); const [favorites, setFavorites] = useState<string[]>([]); const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<{ id: number; productName: string } | null>(null);
  // Hydrate browser-only cart state after mount to avoid server/client markup mismatch.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { try { setCart(JSON.parse(localStorage.getItem('sosedi-cart') || '[]')); setFavorites(JSON.parse(localStorage.getItem('sosedi-favorites') || '[]')); } catch { localStorage.removeItem('sosedi-cart'); localStorage.removeItem('sosedi-favorites'); } setReady(true); }, []);
  useEffect(() => { if (ready) { localStorage.setItem('sosedi-cart', JSON.stringify(cart)); localStorage.setItem('sosedi-favorites', JSON.stringify(favorites)); } }, [cart, favorites, ready]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(null), 3800); return () => window.clearTimeout(timer); }, [toast]);
  const add = useCallback((p: Product, qty = /кг|л/.test(p.unit) ? 100 : 1000) => {
    setCart(old => { const found = old.find(x => x.productId === p.id); const step = /кг|л/.test(p.unit) ? 100 : 1000; const cap = Math.floor(p.stockMilli / step) * step; if (found) return old.map(x => x.productId === p.id ? { ...x, qtyMilli: Math.min(cap, x.qtyMilli + qty), stockMilli: p.stockMilli } : x); return [...old, { productId: p.id, slug: p.slug, name: p.name, unit: p.unit, priceKopecks: p.priceKopecks, qtyMilli: Math.min(qty, cap), emoji: p.emoji, color: p.color, stockMilli: p.stockMilli }]; });
    setToast({ id: Date.now(), productName: p.name });
  }, []);
  const setQty = useCallback((id: string, qty: number) => setCart(old => old.map(x => x.productId === id ? { ...x, qtyMilli: Math.max(100, Math.min(x.stockMilli, qty)) } : x)), []);
  const remove = useCallback((id: string) => setCart(old => old.filter(x => x.productId !== id)), []);
  const toggleFavorite = useCallback((id: string) => setFavorites(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]), []);
  const clear = useCallback(() => setCart([]), []);
  const value = useMemo(() => ({ cart, favorites, add, setQty, remove, toggleFavorite, clear, ready }), [cart, favorites, add, setQty, remove, toggleFavorite, clear, ready]);
  return <Ctx.Provider value={value}>{children}{toast&&<div key={toast.id} className="cart-toast" role="status" aria-live="polite"><span className="toast-check" aria-hidden="true">✓</span><div className="toast-copy"><strong>Добавлено в корзину</strong><span>{toast.productName}</span></div><Link href="/cart" className="toast-link">Открыть</Link><button className="toast-close" onClick={()=>setToast(null)} aria-label="Закрыть уведомление">×</button></div>}</Ctx.Provider>;
}
export function useStore() { const value = useContext(Ctx); if (!value) throw new Error('StoreProvider missing'); return value; }
