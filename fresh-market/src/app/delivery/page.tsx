import Link from 'next/link';
import { CreditCard, Store, Truck } from 'lucide-react';

const steps = [
  { Icon: Truck, title: 'Доставка', text: 'Демонстрационный тариф — 299 ₽ для заказа меньше 2 500 ₽. От этой суммы доставка в демо-сценарии бесплатна. Адрес вводится при оформлении.' },
  { Icon: Store, title: 'Самовывоз', text: 'Можно выбрать самовывоз в форме заказа. Реального пункта выдачи у демонстрационного магазина нет.' },
  { Icon: CreditCard, title: 'Оплата', text: 'Онлайн-оплата не подключена. Заказ сохраняется в локальной базе; деньги не списываются.' },
];

export default function Delivery() {
  return <div className="wrap">
    <div className="page-intro">
      <span className="eyebrow">Понятно до заказа</span>
      <h1>Доставка и оплата</h1>
      <p>В учебной версии можно пройти полный тестовый сценарий оформления заказа — без настоящей оплаты и передачи заказа курьеру.</p>
    </div>
    <div className="info-grid">{steps.map(({ Icon, title, text }) => <article className="info-card" key={title}>
      <span className="icon delivery-icon"><Icon size={24} strokeWidth={1.8} aria-hidden="true" /></span>
      <h3>{title}</h3><p>{text}</p>
    </article>)}</div>
    <div className="delivery-note"><b>Как работает демо:</b><br />Добавь продукты в корзину, укажи тестовые контактные данные и оформи заказ. Система проверит остатки, сохранит заказ и спишет тестовый остаток со склада. Администратор сможет изменить статус или отменить заказ — при отмене остатки вернутся.<br /><br /><Link className="text-link" href="/catalog">Перейти к продуктам ↗</Link></div>
  </div>;
}
