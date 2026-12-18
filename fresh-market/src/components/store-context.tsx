'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartLine, Product } from '@/lib/types';

type StoreValue = { cart: CartLine[]; favorites: string[]; add: (p: Product, qty?: number) => void; setQty: (id: string, qty: number) => void; remove: (id: string) => void; toggleFavorite: (id: string) => void; clear: () => void; ready: boolean };
const Ctx = createContext<StoreValue | null>(null);
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>([]); const [favorites, setFavorites] = useState<string[]>([]); const [ready, setReady] = useState(false);
  // Hydrate browser-only cart state after mount to avoid server/client markup mismatch.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { try { setCart(JSON.parse(localStorage.getItem('sosedi-cart') || '[]')); setFavorites(JSON.parse(localStorage.getItem('sosedi-favorites') || '[]')); } catch { localStorage.removeItem('sosedi-cart'); localStorage.removeItem('sosedi-favorites'); } setReady(true); }, []);
  useEffect(() => { if (ready) { localStorage.setItem('sosedi-cart', JSON.stringify(cart)); localStorage.setItem('sosedi-favorites', JSON.stringify(favorites)); } }, [cart, favorites, ready]);
  const add = useCallback((p: Product, qty = /кг|л/.test(p.unit) ? 100 : 1000) => setCart(old => { const found = old.find(x => x.productId === p.id); const cap = Math.floor(p.stockMilli / (/кг|л/.test(p.unit) ? 100 : 1000)) * (/кг|л/.test(p.unit) ? 100 : 1000); if (found) return old.map(x => x.productId === p.id ? { ...x, qtyMilli: Math.min(cap, x.qtyMilli + qty), stockMilli: p.stockMilli } : x); return [...old, { productId: p.id, slug: p.slug, name: p.name, unit: p.unit, priceKopecks: p.priceKopecks, qtyMilli: Math.min(qty, cap), emoji: p.emoji, color: p.color, stockMilli: p.stockMilli }]; }), []);
  const setQty = useCallback((id: string, qty: number) => setCart(old => old.map(x => x.productId === id ? { ...x, qtyMilli: Math.max(100, Math.min(x.stockMilli, qty)) } : x)), []);
  const remove = useCallback((id: string) => setCart(old => old.filter(x => x.productId !== id)), []);
  const toggleFavorite = useCallback((id: string) => setFavorites(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]), []);
  const clear = useCallback(() => setCart([]), []);
  const value = useMemo(() => ({ cart, favorites, add, setQty, remove, toggleFavorite, clear, ready }), [cart, favorites, add, setQty, remove, toggleFavorite, clear, ready]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useStore() { const value = useContext(Ctx); if (!value) throw new Error('StoreProvider missing'); return value; }
