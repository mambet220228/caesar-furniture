export type CategoryId = "sofas" | "armchairs" | "tables" | "lighting" | "decor";

export interface Category {
  id: CategoryId;
  name: string;
  short: string;
  description: string;
  image: string;
}

export interface ProductDimensions {
  width: number;
  depth: number;
  height: number;
}

export interface ProductVariant {
  id: string;
  name: string;
  colorHex: string;
  priceDelta: number;
  inStock: boolean;
  /** Необязательный остаток. Если не задан, доступный вариант считается единичным. */
  stock?: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: CategoryId;
  priceKopecks: number;
  oldPriceKopecks?: number;
  description: string;
  composition: string;
  care: string;
  dimensions: ProductDimensions;
  variants: ProductVariant[];
  images: string[];
  imageAlts: string[];
  cutoutImage: string;
  /** Реалистичные прозрачные изображения для виртуальной примерки по отделкам. */
  roomImages?: Record<string, string>;
  tags: string[];
  isNew?: boolean;
  createdAt: string;
  order: number;
  pairs?: string[];
}

const UPHOLSTERY: ProductVariant[] = [
  { id: "graphite-boucle", name: "Графитовое букле", colorHex: "#55545A", priceDelta: 0, inStock: true, stock: 4 },
  { id: "sand-silk", name: "Песочный шёлк", colorHex: "#B8A78C", priceDelta: 1_200_000, inStock: true, stock: 2 },
  { id: "black-velvet", name: "Чёрный велюр", colorHex: "#17171B", priceDelta: 1_800_000, inStock: false, stock: 0 },
];

const WOOD: ProductVariant[] = [
  { id: "black-oak", name: "Чёрный дуб", colorHex: "#2B211B", priceDelta: 0, inStock: true, stock: 5 },
  { id: "walnut", name: "Американский орех", colorHex: "#6B4630", priceDelta: 800_000, inStock: true, stock: 3 },
  { id: "white-oak", name: "Белый дуб", colorHex: "#C8B69A", priceDelta: 500_000, inStock: false, stock: 0 },
];

const METAL: ProductVariant[] = [
  { id: "black-metal", name: "Чёрный металл", colorHex: "#1D1D20", priceDelta: 0, inStock: true, stock: 6 },
  { id: "brass", name: "Латунь", colorHex: "#B08D57", priceDelta: 600_000, inStock: true, stock: 2 },
  { id: "nickel", name: "Никель", colorHex: "#A7A7A3", priceDelta: 300_000, inStock: false, stock: 0 },
];

const CERAMIC: ProductVariant[] = [
  { id: "chalk", name: "Мел глянцевый", colorHex: "#D8D1C3", priceDelta: 0, inStock: true, stock: 7 },
  { id: "terracotta", name: "Терракота", colorHex: "#9A5F45", priceDelta: 200_000, inStock: true, stock: 3 },
  { id: "black-stone", name: "Чёрный камень", colorHex: "#26262A", priceDelta: 400_000, inStock: false, stock: 0 },
];

const CUTOUT = (name: string) => `/images/products/${name}-cutout.svg`;
const PHOTO = (name: string) => `/images/products/${name}.jpg`;
const ROOM_IMAGES = (name: string, variants: ProductVariant[]) =>
  Object.fromEntries(
    variants.map((variant) => [variant.id, `/images/products/${name}-room-${variant.id}.png`])
  );

export const CATEGORIES: Category[] = [
  {
    id: "sofas",
    name: "Диваны",
    short: "Диваны",
    description: "Мягкие формы, глубокая посадка и ткани, приятные на ощупь.",
    image: PHOTO("sofa-imperator"),
  },
  {
    id: "armchairs",
    name: "Кресла",
    short: "Кресла",
    description: "Точный силуэт и комфорт для чтения, разговоров и пауз.",
    image: PHOTO("armchair-senat"),
  },
  {
    id: "tables",
    name: "Столы",
    short: "Столы",
    description: "Массив дерева, спокойные линии и надёжные конструкции.",
    image: PHOTO("table-pretor"),
  },
  {
    id: "lighting",
    name: "Свет",
    short: "Свет",
    description: "Тёплый сценарий света и лаконичные корпуса из металла.",
    image: PHOTO("floor-lamp-legion"),
  },
  {
    id: "decor",
    name: "Декор",
    short: "Декор",
    description: "Керамика, зеркала и консоли для завершения интерьера.",
    image: CUTOUT("vase-lavr"),
  },
];

export function categoryById(id: CategoryId): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

export const PRODUCTS: Product[] = [
  {
    id: "sofa-imperator",
    slug: "divan-imperator",
    name: "Диван «Император»",
    category: "sofas",
    priceKopecks: 24_900_000,
    description:
      "Низкий модульный диван с широкими подлокотниками и подушками сиденья из высокоплотного наполнителя. Каркас из массива бука, съёмные чехлы, спокойная геометрия для больших гостиных.",
    composition: "Массив бука, берёзовая фанера, ППУ HR 35/45, букле или шёлк; ножки — чёрный металл.",
    care: "Пыль убирать мягкой щёткой насадки для мебели. Локальные загрязнения — влажной тканью без абразивов. Чехлы рекомендуется сдавать в профессиональную химчистку.",
    dimensions: { width: 240, depth: 105, height: 82 },
    variants: UPHOLSTERY,
    images: [PHOTO("sofa-imperator")],
    imageAlts: ["Диван «Император» в графитовой отделке"],
    cutoutImage: CUTOUT("sofa-imperator"),
    roomImages: ROOM_IMAGES("sofa-imperator", UPHOLSTERY),
    tags: ["диван", "модульный", "букле", "гостиная", "графит"],
    isNew: true,
    createdAt: "2026-11-18",
    order: 10,
    pairs: ["table-pretor", "floor-lamp-legion", "vase-lavr"],
  },
  {
    id: "sofa-lavr",
    slug: "divan-lavr",
    name: "Диван «Лавр»",
    category: "sofas",
    priceKopecks: 21_900_000,
    oldPriceKopecks: 24_900_000,
    description:
      "Двухместный диван с мягкой спинкой и округлыми подлокотниками. Компактная глубина делает его удобным для небольших квартир, а массивная рама добавляет выразительности.",
    composition: "Берёзовая фанера, массив бука, пружинный блок Snake, наполнитель HR 40, съёмные чехлы.",
    care: "Не использовать растворители и отбеливатели. Пятна обрабатывать сразу, не втирая. Вентилировать ткань и избегать прямого солнца.",
    dimensions: { width: 198, depth: 96, height: 86 },
    variants: UPHOLSTERY,
    images: [PHOTO("sofa-lavr")],
    imageAlts: ["Диван «Лавр» в песочной отделке"],
    cutoutImage: CUTOUT("sofa-lavr"),
    roomImages: ROOM_IMAGES("sofa-lavr", UPHOLSTERY),
    tags: ["диван", "двухместный", "шёлк", "компактный", "лавр"],
    createdAt: "2026-10-02",
    order: 20,
    pairs: ["coffee-table-mars", "table-lamp-rim"],
  },
  {
    id: "armchair-senat",
    slug: "kreslo-senat",
    name: "Кресло «Сенат»",
    category: "armchairs",
    priceKopecks: 8_900_000,
    description:
      "Кресло с глубокой посадкой, наклонной спинкой и массивными деревянными подлокотниками. Конструкция рассчитана на длительные вечера с книгой или разговорами.",
    composition: "Каркас из массива ясеня, геометрический пружинный блок, наполнитель HR 40, обивка из букле или шёлка.",
    care: "Деревянные элементы протирать сухой мягкой тканью. Обивку чистить согласно ярлыку производителя, не допускать затирания пятен.",
    dimensions: { width: 88, depth: 92, height: 78 },
    variants: UPHOLSTERY,
    images: [PHOTO("armchair-senat")],
    imageAlts: ["Кресло «Сенат» с деревянными подлокотниками"],
    cutoutImage: CUTOUT("armchair-senat"),
    roomImages: ROOM_IMAGES("armchair-senat", UPHOLSTERY),
    tags: ["кресло", "чтение", "ясень", "букле", "комфорт"],
    isNew: true,
    createdAt: "2026-11-29",
    order: 30,
    pairs: ["floor-lamp-legion", "coffee-table-mars"],
  },
  {
    id: "armchair-avgust",
    slug: "kreslo-avgust",
    name: "Кресло «Август»",
    category: "armchairs",
    priceKopecks: 7_600_000,
    description:
      "Лёгкое кресло на тонком металлическом каркасе с мягкой подушкой и округлым спинным валиком. Хорошо работает в спальне, кабинете или небольшой гостиной.",
    composition: "Стальной каркас с порошковой окраской, ременная поддержка, наполнитель HR 35, съёмный чехол.",
    care: "Металл протирать влажной тканью и сразу сушить. Чехол снимать и чистить по указаниям на ярлыке, не отбеливать.",
    dimensions: { width: 76, depth: 84, height: 74 },
    variants: UPHOLSTERY,
    images: [PHOTO("armchair-avgust")],
    imageAlts: ["Кресло «Август» на металлическом каркасе"],
    cutoutImage: CUTOUT("armchair-avgust"),
    roomImages: ROOM_IMAGES("armchair-avgust", UPHOLSTERY),
    tags: ["кресло", "металл", "спальня", "компактное", "минимализм"],
    createdAt: "2026-09-14",
    order: 40,
    pairs: ["table-lamp-rim", "console-forum"],
  },
  {
    id: "table-pretor",
    slug: "stol-pretor",
    name: "Стол «Претор»",
    category: "tables",
    priceKopecks: 6_400_000,
    description:
      "Обеденный стол на шести массивных ножках с устойчивой траверсой. Шлифованная столешница подчёркивает рисунок дерева и легко выдерживает ежедневное использование.",
    composition: "Столешница — массив дуба 30 мм с масляным покрытием; ножки и траверсы — массив дуба.",
    care: "Использовать подставки под горячую посуду. Пятна удалять слегка влажной тканью, не оставляя воду на поверхности. Раз в год обновлять масляное покрытие.",
    dimensions: { width: 180, depth: 90, height: 75 },
    variants: WOOD,
    images: [PHOTO("table-pretor")],
    imageAlts: ["Обеденный стол «Претор» из чёрного дуба"],
    cutoutImage: CUTOUT("table-pretor"),
    roomImages: ROOM_IMAGES("table-pretor", WOOD),
    tags: ["стол", "обеденный", "дуб", "массив", "гостиная"],
    createdAt: "2026-08-21",
    order: 50,
    pairs: ["armchair-senat", "floor-lamp-legion"],
  },
  {
    id: "table-kogorta",
    slug: "stol-kogorta",
    name: "Стол «Когорта»",
    category: "tables",
    priceKopecks: 7_200_000,
    description:
      "Прямоугольный стол с рельефной кромкой и спрятанными креплениями. Строгая форма подходит для восьми человек и сочетается с кожаными, и металлическими стульями.",
    composition: "Массив ореха или дуба, столешница 35 мм, финишное покрытие на основе твёрдого воска.",
    care: "Протирать мягкой тканью вдоль волокон. Не ставить мокруе посуду без подставки. Избегать абразивных средств и резких перепадов влажности.",
    dimensions: { width: 200, depth: 100, height: 74 },
    variants: WOOD,
    images: [PHOTO("table-kogorta")],
    imageAlts: ["Обеденный стол «Когорта» из американского ореха"],
    cutoutImage: CUTOUT("table-kogorta"),
    roomImages: ROOM_IMAGES("table-kogorta", WOOD),
    tags: ["стол", "обеденный", "орех", "восемь мест", "массив"],
    isNew: true,
    createdAt: "2026-12-01",
    order: 60,
    pairs: ["armchair-avgust", "vase-lavr"],
  },
  {
    id: "coffee-table-mars",
    slug: "stolik-mars",
    name: "Столик «Марс»",
    category: "tables",
    priceKopecks: 3_200_000,
    description:
      "Журнальный столик с двухъярусной столешницей и скульптурным основанием. Нижняя полка освобождает место для книг, а верхняя удобна для чашек и пульта.",
    composition: "Столешницы — шпон дуба на МДФ, основание — стальная труба с порошковой окраской.",
    care: "Пыль удалять сухой салфеткой. Для шпона не использовать спреи непосредственно на поверхность. Протирать верх сухой или слегка влажной тканью.",
    dimensions: { width: 110, depth: 60, height: 38 },
    variants: WOOD,
    images: [PHOTO("coffee-table-mars")],
    imageAlts: ["Журнальный столик «Марс» с двухъярусной столешницей"],
    cutoutImage: CUTOUT("coffee-table-mars"),
    roomImages: ROOM_IMAGES("coffee-table-mars", WOOD),
    tags: ["журнальный столик", "дуб", "два яруса", "гостиная"],
    createdAt: "2026-07-11",
    order: 70,
    pairs: ["sofa-lavr", "armchair-senat"],
  },
  {
    id: "floor-lamp-legion",
    slug: "torsher-legion",
    name: "Торшер «Легион»",
    category: "lighting",
    priceKopecks: 3_800_000,
    description:
      "Торшер с узкой стойкой и вращаемым абажуром. Направленный тёплый свет создаёт локальный сценарий для кресла, дивана или рабочего места.",
    composition: "Сталь с порошковой окраской, абажур — алюминий, источник света — LED 12 Вт, 2700 K (в комплекте).",
    care: "Отключать от сети перед очисткой. Протирать корпус сухой тканью. Абажур не оставлять влажным; не использовать абразивные губки.",
    dimensions: { width: 45, depth: 45, height: 165 },
    variants: METAL,
    images: [PHOTO("floor-lamp-legion")],
    imageAlts: ["Торшер «Легион» с латунной отделкой"],
    cutoutImage: CUTOUT("floor-lamp-legion"),
    roomImages: ROOM_IMAGES("floor-lamp-legion", METAL),
    tags: ["торшер", "свет", "латунь", "led", "гостиная"],
    isNew: true,
    createdAt: "2026-11-08",
    order: 80,
    pairs: ["sofa-imperator", "armchair-senat"],
  },
  {
    id: "table-lamp-rim",
    slug: "lampa-rim",
    name: "Лампа «Рим»",
    category: "lighting",
    priceKopecks: 2_400_000,
    description:
      "Настольная лампа с матовым стеклянным абажуром и компактным основанием. Мягкий рассеянный свет подходит для прикроватной тумбы или рабочего стола.",
    composition: "Основание — металл, абажур — опаловое стекло, LED 8 Вт, 2700 K, диммер.",
    care: "Стекло очищать безворсовой тканью без спирта. Металлическое основание — сухой тканью. Не прикасаться к лампе мокрыми руками.",
    dimensions: { width: 35, depth: 35, height: 52 },
    variants: METAL,
    images: [PHOTO("table-lamp-rim")],
    imageAlts: ["Настольная лампа «Рим» с опаловым стеклянным абажуром"],
    cutoutImage: CUTOUT("table-lamp-rim"),
    roomImages: ROOM_IMAGES("table-lamp-rim", METAL),
    tags: ["лампа", "настольная", "стекло", "свет", "спальня"],
    createdAt: "2026-06-19",
    order: 90,
    pairs: ["sofa-lavr", "console-forum"],
  },
  {
    id: "vase-lavr",
    slug: "vaza-lavr",
    name: "Ваза «Лавр»",
    category: "decor",
    priceKopecks: 1_200_000,
    description:
      "Скульптурная ваза ручной работы с матовой глазурью и выразительным венчиком. Подходит для сухоцветов, ветвей или как самостоятельный объект.",
    composition: "Керамика, глазурь без свинца, ручная работа. Небольшие различия в оттенке и фактуре — часть характера изделия.",
    care: "Мыть вручную мягкой губкой, не использовать посудомоечную машину. Не допускать резкого перепада температур.",
    dimensions: { width: 24, depth: 24, height: 38 },
    variants: CERAMIC,
    images: [CUTOUT("vase-lavr")],
    imageAlts: ["Скульптурная керамическая ваза «Лавр»"],
    cutoutImage: CUTOUT("vase-lavr"),
    tags: ["ваза", "керамика", "декор", "сухоцветы", "ручная работа"],
    createdAt: "2026-10-27",
    order: 100,
    pairs: ["table-pretor", "console-forum"],
  },
  {
    id: "mirror-triumf",
    slug: "zerkalo-triumf",
    name: "Зеркало «Триумф»",
    category: "decor",
    priceKopecks: 2_800_000,
    description:
      "Зеркало в тонкой раме с мягкой фаской. Вертикальный формат визуально увеличивает пространство и подходит для прихожей, спальни или гостиной.",
    composition: "Зеркало 4 мм, рама — алюминий, защитное покрытие, крепёж для настенной установки в комплекте.",
    care: "Протирать безворсовой тканью и средством для стекла, не распыляя жидкость прямо на зеркало. Раму — сухой тканью.",
    dimensions: { width: 80, depth: 3, height: 180 },
    variants: METAL,
    images: [CUTOUT("mirror-triumf")],
    imageAlts: ["Зеркало «Триумф» в тонкой металлической раме"],
    cutoutImage: CUTOUT("mirror-triumf"),
    tags: ["зеркало", "интерьер", "металл", "прихожая", "декор"],
    createdAt: "2026-05-30",
    order: 110,
    pairs: ["console-forum", "table-lamp-rim"],
  },
  {
    id: "console-forum",
    slug: "konsol-forum",
    name: "Консоль «Форум»",
    category: "decor",
    priceKopecks: 5_400_000,
    description:
      "Узкая консоль с одним выдвижным ящиком и открытым нижним отделением. Лаконичный силуэт для коридора, стенда или пространства за диваном.",
    composition: "Корпус — шпон дуба на МДФ, столешница — массив 20 мм, фурнитура — алюминий.",
    care: "Протирать сухой или слегка влажной тканью. Не использовать спирт и ацетон. Выдвижной ящик не перегружать.",
    dimensions: { width: 120, depth: 35, height: 80 },
    variants: WOOD,
    images: [CUTOUT("console-forum")],
    imageAlts: ["Консоль «Форум» из чёрного дуба"],
    cutoutImage: CUTOUT("console-forum"),
    tags: ["консоль", "дуб", "коридор", "хранение", "декор"],
    isNew: true,
    createdAt: "2026-12-03",
    order: 120,
    pairs: ["mirror-triumf", "vase-lavr"],
  },
];

// ------------------------------ helpers ------------------------------

export function productBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function productById(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function variantById(product: Product, variantId: string): ProductVariant | undefined {
  return product.variants.find((v) => v.id === variantId);
}

export function variantStock(product: Product, variantId: string): number {
  const variant = variantById(product, variantId);
  if (!variant?.inStock) return 0;
  return Math.max(0, variant.stock ?? 1);
}

export function totalStock(product: Product): number {
  return product.variants.reduce((sum, variant) => sum + variantStock(product, variant.id), 0);
}

export function inStock(product: Product): boolean {
  return totalStock(product) > 0;
}

export function priceForVariant(product: Product, variantId?: string): number {
  const variant = variantId ? variantById(product, variantId) : undefined;
  return Math.max(0, product.priceKopecks + (variant?.priceDelta ?? 0));
}

export function minProductPrice(product: Product): number {
  return Math.min(...product.variants.map((v) => product.priceKopecks + v.priceDelta));
}

export function dimensionsLabel(product: Product): string {
  const { width, depth, height } = product.dimensions;
  return `${width} × ${depth} × ${height} см`;
}

export function discountPercent(product: Product): number | null {
  if (!product.oldPriceKopecks || product.oldPriceKopecks <= product.priceKopecks) return null;
  return Math.round((1 - product.priceKopecks / product.oldPriceKopecks) * 100);
}

export function productsByCategory(category: CategoryId): Product[] {
  return PRODUCTS.filter((p) => p.category === category);
}

export function relatedProducts(product: Product, count = 4): Product[] {
  const same = PRODUCTS.filter((p) => p.id !== product.id && p.category === product.category);
  const others = PRODUCTS.filter(
    (p) => p.id !== product.id && p.category !== product.category
  ).sort((a, b) => a.order - b.order);
  return [...same, ...others].slice(0, count);
}

export function pairedProducts(product: Product, count = 4): Product[] {
  const byPairs = (product.pairs ?? [])
    .map((id) => productById(id))
    .filter((p): p is Product => Boolean(p))
    .filter((p) => inStock(p));
  if (byPairs.length >= 2) return byPairs.slice(0, count);
  const fallback = PRODUCTS.filter(
    (p) =>
      p.id !== product.id &&
      p.category !== product.category &&
      !byPairs.some((b) => b.id === p.id) &&
      inStock(p)
  ).sort((a, b) => a.order - b.order);
  return [...byPairs, ...fallback].slice(0, count);
}

export function searchProducts(query: string, list: Product[] = PRODUCTS): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  const words = q.split(/\s+/);
  return list.filter((p) => {
    const hay = [
      p.name,
      categoryById(p.category).name,
      p.description,
      p.composition,
      ...p.tags,
      ...p.variants.map((v) => v.name),
    ]
      .join(" ")
      .toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
