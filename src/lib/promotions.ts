export interface Promotion {
  id: string;
  slug: string;
  title: string;
  description: string;
  badge: string;
  discountLabel: string;
  terms: string;
  active: boolean;
  sortOrder: number;
}

export const PROMOTIONS: Promotion[] = [
  {
    id: "promo-sofas-10",
    slug: "sofas-10",
    title: "−10% по промокоду CAESAR10",
    description:
      "Скидка на заказ от 5 000 ₽ при оформлении через сайт. Подходит для обновления гостиной без компромиссов по композиции.",
    badge: "−10%",
    discountLabel: "Промокод CAESAR10",
    terms:
      "Введите промокод CAESAR10 в корзине. Скидка рассчитывается от стоимости товаров и не суммируется с другими промокодами. Доставка, подъём и сборка рассчитываются отдельно.",
    active: true,
    sortOrder: 1,
  },
  {
    id: "promo-free-lift",
    slug: "free-lift",
    title: "Бесплатный подъём на этаж",
    description:
      "При заказе мебели от 150 000 ₽ подъём на этаж включён в стоимость курьерской доставки.",
    badge: "0 ₽",
    discountLabel: "Для заказов от 150 000 ₽",
    terms:
      "Акция распространяется на курьерскую доставку при стоимости товаров после скидки от 150 000 ₽. Сборка рассчитывается отдельно.",
    active: true,
    sortOrder: 2,
  },
  {
    id: "promo-set",
    slug: "living-room-set",
    title: "Комплект для гостиной выгоднее",
    description:
      "Диван, журнальный столик и торшер из подборки CAESAR — единая композиция и специальная цена консьержа.",
    badge: "Комплект",
    discountLabel: "Индивидуальный расчёт",
    terms:
      "Консьерж подберёт доступные отделки, рассчитает доставку, подъём и сборку. Итоговая стоимость фиксируется до оформления заказа.",
    active: true,
    sortOrder: 3,
  },
];
