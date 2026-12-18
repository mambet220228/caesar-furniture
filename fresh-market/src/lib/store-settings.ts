export const STORE_CONFIG = {
  name: 'соседи',
  descriptor: 'ПРОДУКТОВАЯ ЛАВКА',
  email: 'hello@example.test',
  openingHours: 'Ежедневно · 09:00–21:00',
  address: 'Не указан — данные пункта выдачи не предоставлены',
} as const;
export const DELIVERY_FREE_FROM_KOPECKS = 250_000;
export const DELIVERY_FEE_KOPECKS = 29_900;
export const DEMO_DELIVERY_SLOTS = [
  'Сегодня, 18:00–21:00 (демо)',
  'Завтра, 10:00–13:00 (демо)',
  'Завтра, 14:00–18:00 (демо)',
] as const;
