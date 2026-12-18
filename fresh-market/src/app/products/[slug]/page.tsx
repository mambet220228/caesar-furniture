import { notFound } from 'next/navigation';
import { getProduct } from '@/lib/catalog';
import ProductDetail from '@/components/ProductDetail';
export const dynamic='force-dynamic';
export default async function ProductPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const product=getProduct(slug);if(!product||!product.isActive)notFound();return <div className="wrap"><ProductDetail product={product}/></div>}
