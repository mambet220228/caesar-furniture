export type Product = {
  id: string; slug: string; categoryId: string; name: string; description: string; priceKopecks: number; compareAtKopecks: number | null; unit: string; stockMilli: number;
  color: string; emoji: string; badge: string | null; isActive: boolean; isPromotion: boolean; createdAt: number; updatedAt: number;
};
export type CartLine = { productId: string; slug: string; name: string; unit: string; priceKopecks: number; qtyMilli: number; emoji: string; color: string; stockMilli: number };
export const rubles = (kopecks: number) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(kopecks / 100);
export const amountLabel = (milli: number, unit: string) => `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(milli / 1000)} ${unit}`;
export const productTotal = (priceKopecks: number, qtyMilli: number) => Math.round(priceKopecks * qtyMilli / 1000);
