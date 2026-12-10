import type { Category, Product } from "@/lib/products";

const STATIC_PAGE_LABELS: Record<string, string> = {
  "/": "Главная",
  "/catalog": "Каталог · все товары",
  "/cart": "Корзина",
  "/favorites": "Избранное",
  "/checkout": "Оформление заказа",
  "/order/success": "Заказ оформлен",
  "/register": "Регистрация",
  "/login": "Вход",
  "/account": "Личный кабинет",
  "/delivery": "Доставка и оплата",
  "/promotions": "Акции",
  "/about": "О бренде",
  "/contacts": "Контакты",
  "/returns": "Возврат и обмен",
};

const SEGMENT_LABELS: Record<string, string> = {
  sofas: "Диваны", armchairs: "Кресла", tables: "Столы", lighting: "Свет", decor: "Декор",
  catalog: "Каталог", product: "Карточка товара", order: "Заказ", success: "Завершение заказа",
};

function humanize(value: string) {
  return value
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./u, (first) => first.toLocaleUpperCase("ru-RU"));
}

export function pageLabel(
  rawPath: string,
  categories: Pick<Category, "id" | "name">[],
  products: Pick<Product, "slug" | "name">[]
) {
  const path = rawPath.split(/[?#]/, 1)[0] || "/";
  const staticLabel = STATIC_PAGE_LABELS[path];
  if (staticLabel) return staticLabel;

  const productPrefix = "/product/";
  if (path.startsWith(productPrefix)) {
    const slug = path.slice(productPrefix.length);
    const product = products.find((item) => item.slug === slug);
    return product ? `Карточка товара · ${product.name}` : "Карточка товара";
  }

  const categoryPrefix = "/catalog/";
  if (path.startsWith(categoryPrefix)) {
    const id = path.slice(categoryPrefix.length);
    const category = categories.find((item) => item.id === id);
    return category ? `Категория · ${category.name}` : "Категория каталога";
  }

  const words = path.split("/").filter(Boolean).map((segment) => {
    const category = categories.find((item) => item.id === segment);
    return category?.name ?? SEGMENT_LABELS[segment] ?? humanize(segment);
  });
  return words.length ? words.join(" · ") : "Главная";
}
