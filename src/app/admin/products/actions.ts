"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { db, ensureDatabase } from "@/db";
import {
  categories,
  productImages,
  productVariants,
  products,
  stockMovements,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { slugify } from "@/lib/slug";

export interface ProductFormState {
  error?: string;
  success?: string;
}

function clean(value: FormDataEntryValue | null, max = 500) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function numberValue(value: FormDataEntryValue | null, fallback = 0) {
  const parsed = Number(String(value ?? "").replace(",", "."));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function splitList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseImages(value: string) {
  return value
    .split(/\r?\n/)
    .map((line) => {
      const [url, ...altParts] = line.split("|");
      return { url: url.trim(), alt: altParts.join("|").trim() };
    })
    .filter((image) => image.url);
}

export async function saveProduct(
  _prevState: ProductFormState,
  formData: FormData
): Promise<ProductFormState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") redirect("/login?next=/admin/products");

  const existingId = clean(formData.get("id"), 80);
  const id = existingId || randomUUID();
  const name = clean(formData.get("name"), 120);
  const slug = slugify(clean(formData.get("slug"), 100) || name);
  const categoryId = clean(formData.get("categoryId"), 80);
  const description = clean(formData.get("description"), 4000);
  const story = clean(formData.get("story"), 3000);
  const composition = clean(formData.get("composition"), 2000);
  const care = clean(formData.get("care"), 2000);
  const cutoutImage = clean(formData.get("cutoutImage"), 500);
  const priceKopecks = Math.round(numberValue(formData.get("price")) * 100);
  const oldPriceRaw = clean(formData.get("oldPrice"), 30);
  const oldPriceKopecks = oldPriceRaw ? Math.round(numberValue(oldPriceRaw) * 100) : null;
  const width = Math.round(numberValue(formData.get("width")));
  const depth = Math.round(numberValue(formData.get("depth")));
  const height = Math.round(numberValue(formData.get("height")));
  const sortOrder = Math.round(numberValue(formData.get("sortOrder")));
  const isNew = formData.get("isNew") === "on";
  const tags = splitList(clean(formData.get("tags"), 500));
  const pairs = splitList(clean(formData.get("pairs"), 500));
  const images = parseImages(clean(formData.get("images"), 8000));
  const variantNames = formData.getAll("variantName").map((value) => clean(value, 120));
  const variantColors = formData.getAll("variantColor").map((value) => clean(value, 20));
  const variantDeltas = formData.getAll("variantPriceDelta").map((value) => numberValue(value));
  const variantStocks = formData.getAll("variantStock").map((value) => Math.max(0, Math.round(numberValue(value))));
  const variantInStock = formData.getAll("variantInStock").map((value) => value === "true");

  const errors: string[] = [];
  if (name.length < 2) errors.push("Укажите название товара.");
  if (!categoryId) errors.push("Выберите категорию.");
  if (priceKopecks <= 0) errors.push("Укажите цену больше нуля.");
  if (oldPriceKopecks !== null && oldPriceKopecks >= 0 && oldPriceKopecks <= priceKopecks)
    errors.push("Старая цена должна быть больше текущей.");
  if (width <= 0 || depth <= 0 || height <= 0) errors.push("Укажите положительные габариты.");
  if (images.length === 0) errors.push("Добавьте хотя бы одно изображение.");
  if (images.some((image) => !/^(\/|https?:\/\/)/i.test(image.url)))
    errors.push("Изображение должно быть локальным путём или ссылкой http/https.");
  if (variantNames.length === 0 || variantNames.some((variant) => variant.length < 2))
    errors.push("Добавьте хотя бы один вариант отделки с названием.");
  if (variantNames.some((variant, index) => (variantStocks[index] ?? 0) > 0 && variantInStock[index] !== true))
    errors.push("Для варианта с остатком включите наличие.");
  if (errors.length) return { error: errors.join(" ") };

  await ensureDatabase();
  const [category] = await db.select().from(categories).where(eq(categories.id, categoryId)).limit(1);
  if (!category) return { error: "Выбранная категория не найдена." };

  const [duplicate] = await db
    .select({ id: products.id })
    .from(products)
    .where(existingId ? and(eq(products.slug, slug), ne(products.id, existingId)) : eq(products.slug, slug))
    .limit(1);
  if (duplicate) return { error: "Товар с таким адресом (slug) уже существует." };

  const variants = variantNames.map((variantName, index) => {
    const base = slugify(variantName);
    const publicId = variantNames.filter((name) => slugify(name) === base).length > 1
      ? `${base}-${index + 1}`
      : base;
    const stock = Math.max(0, Math.round(variantStocks[index] ?? 0));
    return {
      id: `${id}:${publicId}`,
      productId: id,
      name: variantName,
      colorHex: /^#[0-9a-f]{6}$/i.test(variantColors[index] ?? "")
        ? variantColors[index]
        : "#2B211B",
      priceDelta: Math.round((variantDeltas[index] ?? 0) * 100),
      inStock: stock > 0 && variantInStock[index] === true,
      stock,
      sortOrder: index,
    };
  });

  await db.transaction(async (tx) => {
    const oldVariants = existingId
      ? await tx.select().from(productVariants).where(eq(productVariants.productId, id))
      : [];
    const oldById = new Map(oldVariants.map((variant) => [variant.id, variant]));

    if (existingId) {
      await tx
        .update(products)
        .set({
          name,
          slug,
          categoryId,
          priceKopecks,
          oldPriceKopecks,
          description,
          story,
          composition,
          care,
          width,
          depth,
          height,
          tags: JSON.stringify(tags),
          cutoutImage,
          pairs: JSON.stringify(pairs),
          isNew,
          sortOrder,
        })
        .where(eq(products.id, id));
    } else {
      await tx.insert(products).values({
        id,
        name,
        slug,
        categoryId,
        priceKopecks,
        oldPriceKopecks,
        description,
        story,
        composition,
        care,
        width,
        depth,
        height,
        tags: JSON.stringify(tags),
        cutoutImage,
        pairs: JSON.stringify(pairs),
        isNew,
        createdAt: new Date().toISOString(),
        sortOrder,
      });
    }

    await tx.delete(productVariants).where(eq(productVariants.productId, id));
    await tx.delete(productImages).where(eq(productImages.productId, id));
    await tx.insert(productVariants).values(variants);
    await tx.insert(productImages).values(
      images.map((image, index) => ({
        id: randomUUID(),
        productId: id,
        url: image.url,
        alt: image.alt || name,
        sortOrder: index,
      }))
    );

    const movements = variants.flatMap((variant) => {
      const previous = oldById.get(variant.id)?.stock ?? 0;
      const change = variant.stock - previous;
      return change === 0
        ? []
        : [
            {
              id: randomUUID(),
              productId: id,
              variantId: variant.id,
              change,
              reason: "admin",
              comment: "Изменение остатка через админ-панель",
            },
          ];
    });
    if (movements.length) await tx.insert(stockMovements).values(movements);
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin/products");
  if (!existingId) redirect(`/admin/products/${id}?saved=1`);
  return { success: "Товар сохранён. Изменения уже видны на сайте." };
}

export async function deleteProduct(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") redirect("/login?next=/admin/products");
  const id = clean(formData.get("id"), 80);
  if (!id) return;

  await ensureDatabase();
  await db.delete(products).where(eq(products.id, id));
  revalidatePath("/", "layout");
  revalidatePath("/admin/products");
  redirect("/admin/products?deleted=1");
}
