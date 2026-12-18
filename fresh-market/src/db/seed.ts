import 'server-only';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { db } from './index';
import { categories, products, users } from './schema';

const now = Math.floor(Date.now() / 1000);
const categoryRows = [
  ['veg-fruit', 'Овощи и фрукты', '🍋'], ['dairy', 'Молочное', '🥛'], ['bakery', 'Хлеб и выпечка', '🥖'],
  ['pantry', 'Бакалея', '🫒'], ['drinks', 'Напитки', '🍹'], ['treats', 'Сладкое', '🍫'], ['fish-meat', 'Мясо и рыба', '🐟'],
] as const;
const categoryId = (slug: string) => `cat-${slug}`;
const productsSeed = [
  ['lemon', 'Лимоны солнечные', 'veg-fruit', 'Сочные лимоны с яркой цитрусовой нотой. Для чая, выпечки и соусов.', 18900, 'за кг', 26000, 'lemon', 'СЕЗОН'],
  ['tomatoes', 'Томаты розовые', 'veg-fruit', 'Мясистые томаты для салатов, сэндвичей и неспешного завтрака.', 42900, 'за кг', 18000, 'tomato', 'ХИТ'],
  ['avocado', 'Авокадо хаас', 'veg-fruit', 'Кремовая мякоть и выразительный ореховый вкус. Поштучно.', 22900, 'за шт.', 40000, 'green', null],
  ['pear', 'Груши конференция', 'veg-fruit', 'Сладкие ароматные груши с нежной текстурой.', 34900, 'за кг', 12000, 'pear', null],
  ['strawberry', 'Клубника садовая', 'veg-fruit', 'Нежная сезонная ягода. Упаковка 250 г.', 38900, 'за уп. 250 г', 18000, 'berry', 'СЕЗОН'],
  ['milk', 'Молоко цельное', 'dairy', 'Пастеризованное молоко, бутылка 1 л.', 11900, 'за л', 30000, 'milk', null],
  ['yogurt', 'Йогурт натуральный', 'dairy', 'Нежный йогурт без добавок, стакан 180 г.', 8900, 'за шт.', 22000, 'dairy', null],
  ['butter', 'Масло сливочное', 'dairy', 'Сливочное масло, упаковка 180 г.', 25900, 'за уп.', 14000, 'butter', '−10%'],
  ['cheese', 'Сыр полутвёрдый', 'dairy', 'Сыр с мягким сливочным вкусом, нарезка 200 г.', 34900, 'за уп.', 11000, 'cheese', null],
  ['sourdough', 'Хлеб на закваске', 'bakery', 'Румяная корочка, долгий фермент и мягкий мякиш. Буханка 500 г.', 21900, 'за шт.', 18000, 'bread', 'ИЗ ПЕЧИ'],
  ['croissant', 'Круассан сливочный', 'bakery', 'Слоёный круассан с тонкой хрустящей корочкой.', 12900, 'за шт.', 27000, 'pastry', null],
  ['granola', 'Гранола ореховая', 'pantry', 'Запечённые овсяные хлопья с орехами, пачка 300 г.', 32900, 'за уп.', 10000, 'grain', null],
  ['olive-oil', 'Масло оливковое', 'pantry', 'Оливковое масло первого холодного отжима, 500 мл.', 79900, 'за бут.', 8000, 'oil', 'ВЫБОР'],
  ['pasta', 'Паста ригатони', 'pantry', 'Паста из твёрдых сортов пшеницы, пачка 400 г.', 16900, 'за уп.', 24000, 'pasta', null],
  ['honey', 'Мёд цветочный', 'pantry', 'Цветочный мёд, банка 250 г. Демонстрационный товар.', 35900, 'за банку', 7000, 'honey', null],
  ['kombucha', 'Комбуча малина', 'drinks', 'Освежающий ферментированный напиток, бутылка 330 мл.', 18900, 'за бут.', 13000, 'drink', null],
  ['juice', 'Сок яблочный', 'drinks', 'Яблочный сок прямого отжима, 750 мл.', 24900, 'за бут.', 9000, 'juice', '−15%'],
  ['chocolate', 'Шоколад тёмный', 'treats', 'Тёмный шоколад, плитка 70 г.', 21900, 'за плитку', 16000, 'choco', null],
  ['cinnamon-roll', 'Булочка с корицей', 'treats', 'Мягкая булочка с корицей и лёгкой глазурью.', 14900, 'за шт.', 15000, 'roll', 'ИЗ ПЕЧИ'],
  ['salmon', 'Форель охлаждённая', 'fish-meat', 'Филе форели, весовой товар. Демонстрационная позиция.', 119900, 'за кг', 5000, 'fish', null],
  ['chicken', 'Филе куриное', 'fish-meat', 'Охлаждённое филе, весовой товар. Демонстрационная позиция.', 52900, 'за кг', 9000, 'meat', null],
] as const;

export function ensureSeed() {
  for (const [slug, name, emoji] of categoryRows) {
    if (!db.select().from(categories).where(eq(categories.slug, slug)).get()) {
      db.insert(categories).values({ id: categoryId(slug), slug, name, emoji, sortOrder: categoryRows.findIndex(x => x[0] === slug) }).run();
    }
  }
  for (const [slug, name, category, description, priceKopecks, unit, stockMilli, color, badge] of productsSeed) {
    if (!db.select().from(products).where(eq(products.slug, slug)).get()) {
      const compareAtKopecks = badge?.startsWith('−') ? priceKopecks : null;
      const currentPrice = badge === '−10%' ? Math.round(priceKopecks * 0.9) : badge === '−15%' ? Math.round(priceKopecks * 0.85) : priceKopecks;
      db.insert(products).values({ id: `prd-${slug}`, slug, categoryId: categoryId(category), name, description, priceKopecks: currentPrice, compareAtKopecks, unit, stockMilli, color, emoji: ({ lemon:'🍋', tomato:'🍅', green:'🥑', pear:'🍐', berry:'🍓', milk:'🥛', dairy:'🥣', butter:'🧈', cheese:'🧀', bread:'🍞', pastry:'🥐', grain:'🥣', oil:'🫒', pasta:'🍝', honey:'🍯', drink:'🍹', juice:'🧃', choco:'🍫', roll:'🌀', fish:'🐟', meat:'🍗' } as Record<string,string>)[color] || '🥬', badge, isPromotion: compareAtKopecks !== null, createdAt: now, updatedAt: now }).run();
    }
  }
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password && !db.select().from(users).where(eq(users.email, email)).get()) {
    db.insert(users).values({ id: randomUUID(), email, name: 'Администратор', passwordHash: bcrypt.hashSync(password, 12), role: 'admin', createdAt: now }).run();
  }
}
