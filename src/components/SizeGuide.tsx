"use client";

import { useState } from "react";
import { Ruler, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { dimensionsLabel, type Product } from "@/lib/products";

const HEIGHTS = [165, 180, 190] as const;

export function SizeGuide({
  product,
  open,
  onClose,
}: {
  product: Product;
  open: boolean;
  onClose: () => void;
}) {
  const [humanHeight, setHumanHeight] = useState<(typeof HEIGHTS)[number]>(180);
  const scale = 1.2;
  const baseline = 320;
  const doorX = 42;
  const doorWidth = 80 * scale;
  const doorHeight = 200 * scale;
  const humanX = 222;
  const humanPixelHeight = humanHeight * scale;
  const furnitureX = 392;
  const furnitureWidth = product.dimensions.width * scale;
  const furnitureHeight = product.dimensions.height * scale;
  const needsAccessCheck =
    product.dimensions.width > 80 || product.dimensions.height > 200 || product.dimensions.depth > 80;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      label="Схема габаритов"
      panelClassName="max-w-3xl"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">Планировка пространства</p>
            <h2 className="font-display text-xl font-bold text-bone">Габариты в масштабе</h2>
            <p className="mt-1 text-xs leading-relaxed text-mute">
              {product.name} · {dimensionsLabel(product)}. Сравнение с ростом человека и дверным проёмом 80 × 200 см.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть схему габаритов"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-mute transition hover:bg-lift hover:text-bone"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-mute">
            <Ruler className="h-4 w-4 text-gold" aria-hidden />
            Рост
          </span>
          {HEIGHTS.map((height) => (
            <button
              key={height}
              type="button"
              onClick={() => setHumanHeight(height)}
              aria-pressed={humanHeight === height}
              className="chip !min-h-9 !text-xs"
            >
              {height} см
            </button>
          ))}
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-void/45">
          <svg
            viewBox="0 0 760 380"
            role="img"
            aria-label={`Схема спереди: ${product.name}, ${product.dimensions.width} на ${product.dimensions.height} сантиметров, человек ростом ${humanHeight} сантиметров, дверной проём 80 на 200 сантиметров`}
            className="h-auto w-full"
          >
            <defs>
              <linearGradient id="furnitureFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C8A45D" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#C8A45D" stopOpacity="0.08" />
              </linearGradient>
            </defs>

            <line x1="24" y1={baseline} x2="736" y2={baseline} stroke="#2C2C34" strokeWidth="2" />

            {/* Дверной проём */}
            <rect
              x={doorX}
              y={baseline - doorHeight}
              width={doorWidth}
              height={doorHeight}
              rx="3"
              fill="none"
              stroke="#C8A45D"
              strokeWidth="2"
              strokeDasharray="7 6"
            />
            <text x={doorX + doorWidth / 2} y={baseline - doorHeight - 14} textAnchor="middle" fill="#E1C785" fontSize="13" fontWeight="600">
              Дверь 80 × 200
            </text>
            <text x={doorX + doorWidth / 2} y={baseline + 24} textAnchor="middle" fill="#A6A19A" fontSize="12">
              80 см
            </text>

            {/* Фигура человека */}
            <g stroke="#F4F1EA" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.9">
              <circle
                cx={humanX}
                cy={baseline - humanPixelHeight + 15}
                r="12"
                fill="#F4F1EA"
                stroke="none"
              />
              <line x1={humanX} y1={baseline - humanPixelHeight + 30} x2={humanX} y2={baseline - humanPixelHeight * 0.48} />
              <line x1={humanX} y1={baseline - humanPixelHeight * 0.42} x2={humanX - 24} y2={baseline - humanPixelHeight * 0.2} />
              <line x1={humanX} y1={baseline - humanPixelHeight * 0.42} x2={humanX + 24} y2={baseline - humanPixelHeight * 0.2} />
              <line x1={humanX} y1={baseline - humanPixelHeight * 0.48} x2={humanX - 18} y2={baseline} />
              <line x1={humanX} y1={baseline - humanPixelHeight * 0.48} x2={humanX + 18} y2={baseline} />
            </g>
            <text x={humanX} y={baseline + 24} textAnchor="middle" fill="#A6A19A" fontSize="12">
              {humanHeight} см
            </text>

            {/* Мебель */}
            <rect
              x={furnitureX}
              y={baseline - furnitureHeight}
              width={furnitureWidth}
              height={furnitureHeight}
              rx="10"
              fill="url(#furnitureFill)"
              stroke="#E1C785"
              strokeWidth="2"
            />
            <line
              x1={furnitureX + 10}
              y1={baseline - furnitureHeight * 0.58}
              x2={furnitureX + furnitureWidth - 10}
              y2={baseline - furnitureHeight * 0.58}
              stroke="#C8A45D"
              strokeOpacity="0.45"
            />
            <text
              x={furnitureX + furnitureWidth / 2}
              y={baseline - furnitureHeight / 2 + 4}
              textAnchor="middle"
              fill="#F4F1EA"
              fontSize="14"
              fontWeight="600"
            >
              {product.dimensions.width} × {product.dimensions.height}
            </text>

            {/* Размерные линии */}
            <line x1={furnitureX} y1={baseline + 38} x2={furnitureX + furnitureWidth} y2={baseline + 38} stroke="#C8A45D" />
            <line x1={furnitureX} y1={baseline + 31} x2={furnitureX} y2={baseline + 45} stroke="#C8A45D" />
            <line x1={furnitureX + furnitureWidth} y1={baseline + 31} x2={furnitureX + furnitureWidth} y2={baseline + 45} stroke="#C8A45D" />
            <text x={furnitureX + furnitureWidth / 2} y={baseline + 58} textAnchor="middle" fill="#E1C785" fontSize="12">
              Ширина {product.dimensions.width} см
            </text>
            <line x1={furnitureX + furnitureWidth + 18} y1={baseline - furnitureHeight} x2={furnitureX + furnitureWidth + 18} y2={baseline} stroke="#C8A45D" />
            <line x1={furnitureX + furnitureWidth + 11} y1={baseline - furnitureHeight} x2={furnitureX + furnitureWidth + 25} y2={baseline - furnitureHeight} stroke="#C8A45D" />
            <line x1={furnitureX + furnitureWidth + 11} y1={baseline} x2={furnitureX + furnitureWidth + 25} y2={baseline} stroke="#C8A45D" />
            <text
              x={furnitureX + furnitureWidth + 30}
              y={baseline - furnitureHeight / 2}
              fill="#E1C785"
              fontSize="12"
              transform={`rotate(-90 ${furnitureX + furnitureWidth + 30} ${baseline - furnitureHeight / 2})`}
              textAnchor="middle"
            >
              Высота {product.dimensions.height} см
            </text>
          </svg>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_260px]">
          <div className="rounded-2xl border border-line bg-lift/45 p-4">
            <p className="label !mb-2">Вид сбоку · глубина</p>
            <svg viewBox="0 0 340 250" role="img" aria-label={`Глубина изделия ${product.dimensions.depth} сантиметров`} className="h-auto w-full">
              <line x1="20" y1="214" x2="320" y2="214" stroke="#2C2C34" strokeWidth="2" />
              <rect
                x="82"
                y={214 - product.dimensions.height * 1.05}
                width={product.dimensions.depth * 1.25}
                height={product.dimensions.height * 1.05}
                rx="8"
                fill="url(#furnitureFill)"
                stroke="#E1C785"
                strokeWidth="2"
              />
              <line x1="82" y1="230" x2={82 + product.dimensions.depth * 1.25} y2="230" stroke="#C8A45D" />
              <text x={82 + (product.dimensions.depth * 1.25) / 2} y="247" textAnchor="middle" fill="#E1C785" fontSize="12">
                Глубина {product.dimensions.depth} см
              </text>
            </svg>
          </div>
          <div className={`rounded-2xl border p-4 text-xs leading-relaxed ${needsAccessCheck ? "border-gold/40 bg-gold/5 text-gold-2" : "border-line bg-lift/45 text-mute"}`}>
            <p className="font-semibold text-bone">Проверка доставки</p>
            <p className="mt-2">
              {needsAccessCheck
                ? "Изделие больше стандартного проёма по одному из измерений. Перед заказом уточните ширину коридоров, лифта и возможность демонтажа упаковки или ножек."
                : "Изделие помещается в стандартный дверной проём 80 × 200 см. Всё равно измерьте повороты коридора и место установки."}
            </p>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
