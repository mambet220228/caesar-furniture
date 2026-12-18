import { getProducts } from '@/lib/catalog';
import ProductCard from '@/components/ProductCard';
export const dynamic='force-dynamic';
export default function Promotions(){const items=getProducts().filter(p=>p.isPromotion);return <div className="wrap"><div className="page-intro"><span className="eyebrow">Небольшие приятности</span><h1>Акции и подборки</h1><p>Демонстрационные предложения магазина. Условия можно изменить в каталоге через админ-панель.</p></div><div className="notice" style={{marginBottom:22}}>Это учебный каталог: скидочные цены и зачёркнутая цена сравнения демонстрационные. Итоговая цена заказа проверяется по текущей цене товара на сервере.</div><div className="product-grid" style={{paddingBottom:60}}>{items.map(p=><ProductCard key={p.id} product={p}/>)}</div></div>}
