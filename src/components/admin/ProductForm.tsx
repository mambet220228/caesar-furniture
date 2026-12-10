"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import type { Category, Product } from "@/lib/products";
import { saveProduct, type ProductFormState } from "@/app/admin/products/actions";

interface VariantRow {
  name: string;
  color: string;
  priceDelta: string;
  stock: string;
  inStock: boolean;
}

const initialState: ProductFormState = {};

export function ProductForm({
  categories,
  product,
}: {
  categories: Category[];
  product?: Product;
}) {
  const [state, formAction, pending] = useActionState(saveProduct, initialState);
  const [variants, setVariants] = useState<VariantRow[]>(
    product?.variants.length
      ? product.variants.map((variant) => ({
          name: variant.name,
          color: variant.colorHex,
          priceDelta: String(variant.priceDelta / 100),
          stock: String(variant.stock ?? 0),
          inStock: variant.inStock,
        }))
      : [{ name: "", color: "#2B211B", priceDelta: "0", stock: "1", inStock: true }]
  );
  const images = product?.images
    .map((url, index) => `${url} | ${product.imageAlts[index] ?? product.name}`)
    .join("\n");

  const updateVariant = (index: number, patch: Partial<VariantRow>) => {
    setVariants((rows) => rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)));
  };

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="id" value={product?.id ?? ""} />

      {state.error ? (
        <p className="rounded-xl border border-red-400/40 bg-red-400/10 p-4 text-sm text-red-200" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="rounded-xl border border-emerald-400/40 bg-emerald-400/10 p-4 text-sm text-emerald-200" role="status">
          {state.success}
        </p>
      ) : null}

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-bone">Основное</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="label">Название *</span>
            <input name="name" required maxLength={120} defaultValue={product?.name} className="input" />
          </label>
          <label className="block">
            <span className="label">Адрес страницы (slug)</span>
            <input name="slug" maxLength={100} defaultValue={product?.slug} className="input" placeholder="Например: divan-imperator" />
          </label>
          <label className="block">
            <span className="label">Категория *</span>
            <select name="categoryId" required defaultValue={product?.category ?? categories[0]?.id} className="input">
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label">Цена, ₽ *</span>
            <input name="price" required inputMode="decimal" defaultValue={product ? product.priceKopecks / 100 : ""} className="input" />
          </label>
          <label className="block">
            <span className="label">Старая цена, ₽</span>
            <input name="oldPrice" inputMode="decimal" defaultValue={product?.oldPriceKopecks ? product.oldPriceKopecks / 100 : ""} className="input" />
          </label>
          <label className="block sm:col-span-2">
            <span className="label">Описание *</span>
            <textarea name="description" required rows={4} maxLength={4000} defaultValue={product?.description} className="input resize-y" />
          </label>
          <label className="block sm:col-span-2">
            <span className="label">История и идея предмета</span>
            <textarea name="story" rows={4} maxLength={3000} defaultValue={product?.story} className="input resize-y" placeholder="Что вдохновило форму, чем предмет отличается, какую атмосферу создаёт?" />
          </label>
          <label className="block">
            <span className="label">Состав *</span>
            <textarea name="composition" required rows={3} maxLength={2000} defaultValue={product?.composition} className="input resize-y" />
          </label>
          <label className="block">
            <span className="label">Уход *</span>
            <textarea name="care" required rows={3} maxLength={2000} defaultValue={product?.care} className="input resize-y" />
          </label>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-bone">Габариты и витрина</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-4">
          <label className="block">
            <span className="label">Ширина, см *</span>
            <input name="width" required inputMode="numeric" defaultValue={product?.dimensions.width} className="input" />
          </label>
          <label className="block">
            <span className="label">Глубина, см *</span>
            <input name="depth" required inputMode="numeric" defaultValue={product?.dimensions.depth} className="input" />
          </label>
          <label className="block">
            <span className="label">Высота, см *</span>
            <input name="height" required inputMode="numeric" defaultValue={product?.dimensions.height} className="input" />
          </label>
          <label className="block">
            <span className="label">Порядок</span>
            <input name="sortOrder" inputMode="numeric" defaultValue={product?.order ?? 0} className="input" />
          </label>
          <label className="block sm:col-span-2">
            <span className="label">Теги через запятую</span>
            <input name="tags" defaultValue={product?.tags.join(", ")} className="input" placeholder="диван, букле, премиум" />
          </label>
          <label className="block sm:col-span-2">
            <span className="label">Связанные товары (ID через запятую)</span>
            <input name="pairs" defaultValue={product?.pairs?.join(", ")} className="input" placeholder="table-pretor, floor-lamp-legion" />
          </label>
          <label className="block sm:col-span-2">
            <span className="label">PNG/SVG силуэт для схемы</span>
            <input name="cutoutImage" defaultValue={product?.cutoutImage} className="input" placeholder="/images/products/divan-imperator-cutout.svg" />
          </label>
          <label className="flex items-center gap-3 self-end rounded-xl border border-line px-4 py-3 text-sm text-bone/90">
            <input name="isNew" type="checkbox" defaultChecked={product?.isNew} className="h-5 w-5 accent-[#C8A45D]" />
            Новинка
          </label>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-bone">Варианты отделки и остатки *</h2>
        <p className="mt-2 text-xs text-mute">
          Остаток списывается при оформлении заказа и возвращается при отмене.
        </p>
        <div className="mt-5 space-y-3">
          {variants.map((variant, index) => (
            <div key={index} className="grid gap-3 rounded-2xl border border-line bg-lift/30 p-4 sm:grid-cols-[1.4fr_70px_120px_110px_130px_44px] sm:items-end">
              <label className="block">
                <span className="label">Название</span>
                <input name="variantName" required value={variant.name} onChange={(event) => updateVariant(index, { name: event.target.value })} className="input" />
              </label>
              <label className="block">
                <span className="label">Цвет</span>
                <input name="variantColor" type="color" value={variant.color} onChange={(event) => updateVariant(index, { color: event.target.value })} className="input h-11 !p-1" />
              </label>
              <label className="block">
                <span className="label">Доплата, ₽</span>
                <input name="variantPriceDelta" inputMode="decimal" value={variant.priceDelta} onChange={(event) => updateVariant(index, { priceDelta: event.target.value })} className="input" />
              </label>
              <label className="block">
                <span className="label">Остаток</span>
                <input name="variantStock" inputMode="numeric" value={variant.stock} onChange={(event) => updateVariant(index, { stock: event.target.value })} className="input" />
              </label>
              <label className="block">
                <span className="label">Наличие</span>
                <select name="variantInStock" value={variant.inStock ? "true" : "false"} onChange={(event) => updateVariant(index, { inStock: event.target.value === "true" })} className="input">
                  <option value="true">В наличии</option>
                  <option value="false">Нет</option>
                </select>
              </label>
              <button
                type="button"
                onClick={() => setVariants((rows) => rows.filter((_, rowIndex) => rowIndex !== index))}
                disabled={variants.length === 1}
                aria-label="Удалить вариант"
                className="grid h-11 w-11 place-items-center rounded-full text-mute transition hover:bg-red-400/10 hover:text-red-300 disabled:opacity-30"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setVariants((rows) => [...rows, { name: "", color: "#2B211B", priceDelta: "0", stock: "0", inStock: false }])} className="btn btn-ghost mt-4">
          <Plus className="h-4 w-4 text-gold" aria-hidden />
          Добавить вариант
        </button>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-bone">Изображения *</h2>
        <p className="mt-2 text-xs text-mute">По одному адресу на строку. Формат: путь или URL | подпись.</p>
        <textarea name="images" required rows={6} defaultValue={images} className="input mt-4 resize-y font-mono text-xs" placeholder={"/images/products/novyy-tovar.jpg | Диван «Новый»"} />
      </section>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className="btn btn-gold">
          <Save className="h-4 w-4" aria-hidden />
          {pending ? "Сохраняем…" : "Сохранить товар"}
        </button>
        <Link href="/admin/products" className="btn btn-ghost">Отмена</Link>
      </div>
    </form>
  );
}
