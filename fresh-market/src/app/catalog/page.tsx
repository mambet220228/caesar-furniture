import { getCategories, getProducts } from '@/lib/catalog';
import CatalogView from '@/components/CatalogView';
export const dynamic='force-dynamic';
export default async function CatalogPage({searchParams}:{searchParams:Promise<{q?:string;category?:string}>}){const params=await searchParams;return <div className="wrap"><div className="page-intro"><span className="eyebrow">Свежая подборка</span><h1>Каталог продуктов</h1><p>Выбирай знакомое и открывай новое. Цены показаны за указанную единицу товара.</p></div><CatalogView products={getProducts()} categories={getCategories()} initialQuery={params.q||''} initialCategory={params.category||''}/></div>}
