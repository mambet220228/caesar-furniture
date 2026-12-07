"use client";

import { useEffect, useState } from "react";
import { variantById, type Product } from "@/lib/products";

/** Перекрашивает нейтральный SVG-силуэт в выбранную отделку. */
export function useColorizedCutout(product: Product, variantId?: string) {
  const [src, setSrc] = useState(product.cutoutImage);

  useEffect(() => {
    const variant = variantById(product, variantId ?? product.variants[0]?.id ?? "");
    if (!variant) return;

    const controller = new AbortController();
    let objectUrl: string | null = null;

    fetch(product.cutoutImage, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("cutout");
        return response.text();
      })
      .then((svg) => {
        const colored = svg.replace(/#8B8175/gi, variant.colorHex.toUpperCase());
        objectUrl = URL.createObjectURL(new Blob([colored], { type: "image/svg+xml" }));
        setSrc(objectUrl);
      })
      .catch(() => {
        // Статичный силуэт остаётся корректным фолбэком, если fetch недоступен.
        if (!controller.signal.aborted) setSrc(product.cutoutImage);
      });

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [product, variantId]);

  return src;
}

export function ProductCutout({
  product,
  variantId,
  alt,
  className,
  loading = "lazy",
  fetchPriority,
}: {
  product: Product;
  variantId?: string;
  alt: string;
  className?: string;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
}) {
  const src = useColorizedCutout(product, variantId);
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={loading}
      fetchPriority={fetchPriority}
      decoding="async"
      draggable={false}
    />
  );
}
