import FavoritesView from '@/components/FavoritesView';
import { getProducts } from '@/lib/catalog';
export const dynamic='force-dynamic';
export default function FavoritesPage(){return <div className="wrap"><div className="page-intro"><span className="eyebrow">Сохранённое</span><h1>Избранное</h1><p>Любимые находки — в одном месте.</p></div><FavoritesView products={getProducts()}/></div>}
