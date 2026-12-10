import { asc, inArray } from "drizzle-orm";
import { db, ensureDatabase } from "@/db";
import {
  categories as categoriesTable,
  productImages,
  products as productsTable,
  productVariants,
} from "@/db/schema";
import type { Category, CategoryId, Product } from "@/lib/products";
import { ensureAutomaticBackup } from "@/lib/backup";

export interface Catalog {
  categories: Category[];
  products: Product[];
}

function parseStringArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function publicVariantId(productId: string, storedId: string) {
  const prefix = `${productId}:`;
  return storedId.startsWith(prefix) ? storedId.slice(prefix.length) : storedId;
}

export async function getCatalog(): Promise<Catalog> {
  await ensureDatabase();
  await ensureAutomaticBackup();

  const [categoryRows, productRows] = await Promise.all([
    db.select().from(categoriesTable).orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.name)),
    db
      .select()
      .from(productsTable)
      .orderBy(asc(productsTable.sortOrder), asc(productsTable.createdAt)),
  ]);

  const categories: Category[] = categoryRows.map((row) => ({
    id: row.id as CategoryId,
    name: row.name,
    short: row.short || row.name,
    description: row.description,
    image: row.image,
  }));

  if (productRows.length === 0) return { categories, products: [] };

  const productIds = productRows.map((row) => row.id);
  const [variantRows, imageRows] = await Promise.all([
    db
      .select()
      .from(productVariants)
      .where(inArray(productVariants.productId, productIds))
      .orderBy(asc(productVariants.sortOrder), asc(productVariants.name)),
    db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.sortOrder), asc(productImages.id)),
  ]);

  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const products = productRows.map((row): Product => {
    const category = categoryById.get(row.categoryId as CategoryId);
    const variants = variantRows
      .filter((variant) => variant.productId === row.id)
      .map((variant) => ({
        id: publicVariantId(row.id, variant.id),
        name: variant.name,
        colorHex: variant.colorHex,
        priceDelta: variant.priceDelta,
        inStock: variant.inStock && variant.stock > 0,
        stock: Math.max(0, variant.stock),
      }));
    const images = imageRows
      .filter((image) => image.productId === row.id)
      .map((image) => image.url)
      .filter(Boolean);
    const imageAlts = imageRows
      .filter((image) => image.productId === row.id)
      .map((image) => image.alt || row.name);
    const fallbackImage = category?.image || "/images/products/sofa-imperator.jpg";

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: row.categoryId as CategoryId,
      priceKopecks: row.priceKopecks,
      oldPriceKopecks: row.oldPriceKopecks ?? undefined,
      description: row.description,
      story: row.story || undefined,
      composition: row.composition,
      care: row.care,
      dimensions: {
        width: row.width,
        depth: row.depth,
        height: row.height,
      },
      variants: variants.length
        ? variants
        : [
            {
              id: "default",
              name: "Стандартная отделка",
              colorHex: "#2B211B",
              priceDelta: 0,
              inStock: false,
              stock: 0,
            },
          ],
      images: images.length ? images : [fallbackImage],
      imageAlts: imageAlts.length ? imageAlts : [row.name],
      cutoutImage: row.cutoutImage,
      tags: parseStringArray(row.tags),
      pairs: parseStringArray(row.pairs),
      isNew: row.isNew,
      createdAt: row.createdAt,
      order: row.sortOrder,
    };
  });

  return { categories, products };
}

export async function getProductBySlug(slug: string) {
  const { products } = await getCatalog();
  return products.find((product) => product.slug === slug);
}

export async function getProductById(id: string) {
  const { products } = await getCatalog();
  return products.find((product) => product.id === id);
}

export function relatedCatalogProducts(product: Product, products: Product[], count = 4) {
  const same = products.filter((item) => item.id !== product.id && item.category === product.category);
  const others = products
    .filter((item) => item.id !== product.id && item.category !== product.category)
    .sort((a, b) => a.order - b.order);
  return [...same, ...others].slice(0, count);
}

export function pairedCatalogProducts(product: Product, products: Product[], count = 4) {
  const byId = new Map(products.map((item) => [item.id, item]));
  const paired = (product.pairs ?? [])
    .map((id) => byId.get(id))
    .filter((item): item is Product => Boolean(item))
    .filter((item) => item.variants.some((variant) => variant.inStock && (variant.stock ?? 1) > 0));
  if (paired.length >= 2) return paired.slice(0, count);

  const fallback = products
    .filter(
      (item) =>
        item.id !== product.id &&
        item.category !== product.category &&
        !paired.some((pairedItem) => pairedItem.id === item.id) &&
        item.variants.some((variant) => variant.inStock && (variant.stock ?? 1) > 0)
    )
    .sort((a, b) => a.order - b.order);
  return [...paired, ...fallback].slice(0, count);
}
