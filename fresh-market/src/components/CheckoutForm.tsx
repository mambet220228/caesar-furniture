'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock3, MapPin, PackageCheck, Store, Truck, UserRound } from 'lucide-react';
import { useStore } from './store-context';
import ProductArtwork from './ProductArtwork';
import { productTotal, rubles } from '@/lib/types';
import { DELIVERY_FEE_KOPECKS, DELIVERY_FREE_FROM_KOPECKS, DEMO_DELIVERY_SLOTS } from '@/lib/store-settings';

export default function CheckoutForm() {
  const { cart, clear, ready } = useStore();
  const router = useRouter();
  const [method, setMethod] = useState<'delivery' | 'pickup'>('delivery');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const subtotal = cart.reduce((sum, item) => sum + productTotal(item.priceKopecks, item.qtyMilli), 0);
  const fee = method === 'delivery' && subtotal < DELIVERY_FREE_FROM_KOPECKS ? DELIVERY_FEE_KOPECKS : 0;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!cart.length) {
      setError('Корзина пуста');
      return;
    }
    setError('');
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: fd.get('name'), phone: fd.get('phone'), email: fd.get('email'), method,
          address: method === 'delivery' ? fd.get('address') : null,
          deliverySlot: method === 'delivery' ? fd.get('slot') : null,
          comment: fd.get('comment'),
          items: cart.map(item => ({ productId: item.productId, qtyMilli: item.qtyMilli })),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || 'Не удалось оформить заказ');
      sessionStorage.setItem('sosedi-last-order', JSON.stringify(data));
      clear();
      router.push(`/order/success?number=${encodeURIComponent(data.orderNumber)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка соединения');
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <div className="empty-state">Загружаем данные…</div>;
  if (!cart.length) return <div className="wrap checkout-empty"><div className="empty-state"><span className="empty-mark"><Store size={25} aria-hidden="true" /></span><h2>Корзина пуста</h2><p>Сначала выбери товары в каталоге.</p><a href="/catalog" className="button-primary">Перейти в каталог</a></div></div>;

  return <main className="wrap checkout-page">
    <div className="page-intro checkout-page-intro">
      <span className="eyebrow">Последний шаг · тестовый заказ</span>
      <h1>Оформление заказа</h1>
      <p>Заполни данные для демонстрации. Заказ сохранится только в локальной базе магазина.</p>
    </div>
    <div className="checkout-layout">
      <form className="checkout-form" onSubmit={submit}>
        <section className="checkout-panel" aria-labelledby="checkout-contact-title">
          <div className="checkout-panel-heading"><span className="checkout-step"><UserRound size={17} aria-hidden="true" /></span><div><h2 id="checkout-contact-title">Контактные данные</h2><p>Кому подготовить заказ</p></div></div>
          <div className="form-grid">
            <div className="field"><label htmlFor="name">Имя</label><input id="name" name="name" required minLength={2} maxLength={100} autoComplete="name" placeholder="Например, Анна" /></div>
            <div className="field"><label htmlFor="phone">Телефон</label><input id="phone" name="phone" required minLength={7} maxLength={30} autoComplete="tel" placeholder="+7 …" /></div>
            <div className="field full"><label htmlFor="email">Электронная почта</label><input id="email" name="email" type="email" required maxLength={120} autoComplete="email" placeholder="name@example.ru" /></div>
          </div>
        </section>

        <section className="checkout-panel" aria-labelledby="checkout-receive-title">
          <div className="checkout-panel-heading"><span className="checkout-step"><PackageCheck size={17} aria-hidden="true" /></span><div><h2 id="checkout-receive-title">Получение заказа</h2><p>Выбери удобный вариант</p></div></div>
          <fieldset className="field full checkout-method-field">
            <legend>Способ получения</legend>
            <div className="radio-row">
              <label className={`radio-card ${method === 'delivery' ? 'selected' : ''}`}>
                <input type="radio" name="method" value="delivery" checked={method === 'delivery'} onChange={() => setMethod('delivery')} />
                <span className="radio-card-copy"><b><Truck size={16} aria-hidden="true" />Доставка</b><small>299 ₽ · бесплатно от 2 500 ₽</small></span>
              </label>
              <label className={`radio-card ${method === 'pickup' ? 'selected' : ''}`}>
                <input type="radio" name="method" value="pickup" checked={method === 'pickup'} onChange={() => setMethod('pickup')} />
                <span className="radio-card-copy"><b><Store size={16} aria-hidden="true" />Самовывоз</b><small>В тестовом сценарии</small></span>
              </label>
            </div>
          </fieldset>
          {method === 'delivery' ? <div className="checkout-delivery-fields">
            <div className="field full"><label htmlFor="address">Адрес доставки</label><div className="input-with-icon"><MapPin size={17} aria-hidden="true" /><input id="address" name="address" required maxLength={250} autoComplete="street-address" placeholder="Улица, дом, квартира" /></div></div>
            <div className="field full"><label htmlFor="slot">Удобный интервал</label><div className="input-with-icon"><Clock3 size={17} aria-hidden="true" /><select id="slot" name="slot">{DEMO_DELIVERY_SLOTS.map(slot => <option key={slot}>{slot}</option>)}</select></div></div>
          </div> : <div className="pickup-hint"><Store size={17} aria-hidden="true" /><span>Это демонстрационный самовывоз — реального пункта выдачи у магазина нет.</span></div>}
        </section>

        <section className="checkout-panel checkout-comment-panel" aria-labelledby="checkout-comment-title">
          <div className="checkout-panel-heading"><span className="checkout-step checkout-step-text">03</span><div><h2 id="checkout-comment-title">Комментарий</h2><p>Необязательно</p></div></div>
          <div className="field full"><label htmlFor="comment">Пожелание к заказу</label><textarea id="comment" name="comment" maxLength={500} placeholder="Например, позвонить у подъезда" /></div>
        </section>

        {error && <p className="form-error checkout-error" role="alert">{error}</p>}
        <div className="checkout-submit-row"><button className="button-primary" disabled={busy} type="submit">{busy ? 'Проверяем и сохраняем…' : 'Подтвердить тестовый заказ'}</button><p>Деньги не списываются. Реальный курьер не вызывается.</p></div>
      </form>

      <aside className="checkout-summary-wrap" aria-label="Состав заказа и итоговая стоимость">
        <div className="checkout-summary">
          <div className="checkout-summary-heading"><h2>Ваш заказ</h2><span>{cart.length} {cart.length === 1 ? 'товар' : cart.length < 5 ? 'товара' : 'товаров'}</span></div>
          <div className="checkout-summary-items">{cart.map(item => <div className="checkout-summary-item" key={item.productId}>
            <ProductArtwork color={item.color} className="checkout-product-art" />
            <div className="checkout-item-copy"><b>{item.name}</b><small>{new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(item.qtyMilli / 1000)} {item.unit.replace('за ', '')} × {rubles(item.priceKopecks)}</small></div>
            <strong>{rubles(productTotal(item.priceKopecks, item.qtyMilli))}</strong>
          </div>)}</div>
          <div className="checkout-costs"><div className="summary-row"><span>Товары</span><b>{rubles(subtotal)}</b></div><div className="summary-row"><span>Доставка</span><b>{fee ? rubles(fee) : 'Бесплатно'}</b></div><div className="summary-row total"><span>Итого</span><b>{rubles(subtotal + fee)}</b></div></div>
          <div className="checkout-demo-note"><PackageCheck size={17} aria-hidden="true" /><span>Тестовый заказ сохранится в локальной базе. Оплата отключена.</span></div>
        </div>
      </aside>
    </div>
  </main>;
}
