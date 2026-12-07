"use client";

/* eslint-disable react-hooks/set-state-in-effect -- intentional UI/hydration synchronization */

import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Download, FlipHorizontal2, ImagePlus, Move, RotateCcw, Upload, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { useColorizedCutout } from "@/components/ProductCutout";
import { priceForVariant, variantById, type Product } from "@/lib/products";
import { clamp, formatKopecks } from "@/lib/money";

const DEMO_ROOMS = [
  { src: "/images/rooms/living-room.jpg", label: "Гостиная" },
  { src: "/images/rooms/bedroom-room.jpg", label: "Спальня" },
];

const DEFAULT_TRANSFORM = {
  x: 50,
  y: 70,
  scale: 75,
  rotation: 0,
  flipped: false,
  shadow: 55,
};

type Transform = typeof DEFAULT_TRANSFORM;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image"));
    image.src = src;
  });
}

export function RoomFittingModal({
  product,
  open,
  onClose,
}: {
  product: Product;
  open: boolean;
  onClose: () => void;
}) {
  const firstAvailable = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable.id);
  const [roomSrc, setRoomSrc] = useState(DEMO_ROOMS[0].src);
  const [roomLabel, setRoomLabel] = useState(DEMO_ROOMS[0].label);
  const [transform, setTransform] = useState<Transform>(DEFAULT_TRANSFORM);
  const [saveBusy, setSaveBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const uploadedUrlRef = useRef<string | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    x: number;
    y: number;
  } | null>(null);
  const fileId = useId();
  const titleId = useId();
  const cutoutSrc = useColorizedCutout(product, variantId);
  const variant = variantById(product, variantId) ?? product.variants[0];
  const price = priceForVariant(product, variant.id);

  useEffect(() => {
    if (open) {
      const initial = product.variants.find((v) => v.inStock) ?? product.variants[0];
      setVariantId(initial.id);
      setTransform(DEFAULT_TRANSFORM);
      setError(null);
    }
  }, [open, product]);

  useEffect(() => {
    return () => {
      if (uploadedUrlRef.current) URL.revokeObjectURL(uploadedUrlRef.current);
    };
  }, []);

  const chooseDemo = (room: (typeof DEMO_ROOMS)[number]) => {
    if (uploadedUrlRef.current) {
      URL.revokeObjectURL(uploadedUrlRef.current);
      uploadedUrlRef.current = null;
    }
    setRoomSrc(room.src);
    setRoomLabel(room.label);
    setTransform(DEFAULT_TRANSFORM);
    setError(null);
  };

  const uploadRoom = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Выберите файл изображения.");
      return;
    }
    if (uploadedUrlRef.current) URL.revokeObjectURL(uploadedUrlRef.current);
    const url = URL.createObjectURL(file);
    uploadedUrlRef.current = url;
    setRoomSrc(url);
    setRoomLabel(file.name);
    setTransform(DEFAULT_TRANSFORM);
    setError(null);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: transform.x,
      y: transform.y,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const stage = stageRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !stage) return;
    const rect = stage.getBoundingClientRect();
    const dx = ((event.clientX - drag.startX) / rect.width) * 100;
    const dy = ((event.clientY - drag.startY) / rect.height) * 100;
    setTransform((current) => ({
      ...current,
      x: clamp(drag.x + dx, 0, 100),
      y: clamp(drag.y + dy, 0, 100),
    }));
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const savePhoto = async () => {
    const stage = stageRef.current;
    if (!stage) return;
    setSaveBusy(true);
    setError(null);
    try {
      const [room, furniture] = await Promise.all([loadImage(roomSrc), loadImage(cutoutSrc)]);
      const rect = stage.getBoundingClientRect();
      const width = Math.max(1200, Math.round(rect.width * 2));
      const height = Math.round((width * rect.height) / rect.width);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas");

      // Фон комнаты: cover, как в CSS.
      const coverScale = Math.max(width / room.naturalWidth, height / room.naturalHeight);
      const roomWidth = room.naturalWidth * coverScale;
      const roomHeight = room.naturalHeight * coverScale;
      ctx.drawImage(
        room,
        (width - roomWidth) / 2,
        (height - roomHeight) / 2,
        roomWidth,
        roomHeight
      );

      // Мягкая овальная тень.
      const shadowScale = transform.scale / 100;
      const shadowRadius = width * 0.24 * shadowScale;
      ctx.save();
      ctx.translate((transform.x / 100) * width, (transform.y / 100) * height + height * 0.1);
      ctx.scale(1, 0.24);
      ctx.globalAlpha = transform.shadow / 100;
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, shadowRadius);
      gradient.addColorStop(0, "rgba(0,0,0,0.72)");
      gradient.addColorStop(0.55, "rgba(0,0,0,0.34)");
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, shadowRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Мебель.
      const baseWidth = width * 0.55;
      const baseHeight = baseWidth * (furniture.naturalHeight / furniture.naturalWidth);
      const furnitureWidth = baseWidth * shadowScale;
      const furnitureHeight = baseHeight * shadowScale;
      ctx.save();
      ctx.translate((transform.x / 100) * width, (transform.y / 100) * height);
      ctx.rotate((transform.rotation * Math.PI) / 180);
      ctx.scale(transform.flipped ? -1 : 1, 1);
      ctx.drawImage(
        furniture,
        -furnitureWidth / 2,
        -furnitureHeight / 2,
        furnitureWidth,
        furnitureHeight
      );
      ctx.restore();

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("blob");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "room-preview.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError("Не удалось сохранить изображение. Попробуйте другую фотографию комнаты.");
    } finally {
      setSaveBusy(false);
    }
  };

  const furnitureStyle = {
    left: `${transform.x}%`,
    top: `${transform.y}%`,
    transform: `translate(-50%, -50%) rotate(${transform.rotation}deg) scale(${transform.scale / 100}) scaleX(${transform.flipped ? -1 : 1})`,
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      label={`Примерить в комнате: ${product.name}`}
      labelledBy={titleId}
      panelClassName="max-w-6xl"
    >
      <div className="p-4 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">Виртуальная примерка</p>
            <h2 id={titleId} className="font-display text-xl font-bold text-bone sm:text-2xl">
              {product.name} в вашей комнате
            </h2>
            <p className="mt-1 text-xs text-mute">
              Загрузите фото или выберите демо-интерьер. Перетащите мебель и настройте масштаб.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть примерку"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-mute transition hover:bg-lift hover:text-bone"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_300px]">
          <div>
            <div
              ref={stageRef}
              className="relative aspect-[4/3] w-full touch-none overflow-hidden rounded-2xl border border-line bg-void"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={roomSrc}
                alt={`Комната: ${roomLabel}`}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                draggable={false}
              />
              <div
                aria-hidden
                className="pointer-events-none absolute rounded-full blur-[6px]"
                style={{
                  left: `${transform.x}%`,
                  top: `${transform.y + 10}%`,
                  width: `${48 * (transform.scale / 100)}%`,
                  height: `${10 * (transform.scale / 100)}%`,
                  opacity: transform.shadow / 100,
                  transform: "translate(-50%, -50%)",
                  background:
                    "radial-gradient(ellipse at center, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.38) 48%, rgba(0,0,0,0) 72%)",
                }}
              />
              <div
                role="img"
                aria-label={`${product.name}, отделка ${variant.name}. Перетащите, чтобы изменить положение.`}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                className="absolute w-[55%] cursor-grab touch-none select-none active:cursor-grabbing"
                style={furnitureStyle}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cutoutSrc}
                  alt=""
                  className="pointer-events-none h-auto w-full select-none object-contain"
                  draggable={false}
                />
              </div>
              <div className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-void/70 px-2.5 py-1 text-[0.65rem] font-medium text-bone/85 backdrop-blur">
                <Move className="h-3.5 w-3.5 text-gold" aria-hidden />
                Перетащите мебель
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label
                htmlFor={fileId}
                className="btn btn-ghost !min-h-10 cursor-pointer !px-4 !text-[0.68rem]"
              >
                <Upload className="h-4 w-4 text-gold" aria-hidden />
                Загрузить фото комнаты
              </label>
              <input
                id={fileId}
                type="file"
                accept="image/*"
                onChange={uploadRoom}
                className="sr-only"
              />
              <span className="text-xs text-mute">или быстрый тест:</span>
              {DEMO_ROOMS.map((room) => (
                <button
                  key={room.src}
                  type="button"
                  onClick={() => chooseDemo(room)}
                  aria-pressed={roomSrc === room.src}
                  className={`flex items-center gap-2 rounded-full border px-2 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.1em] transition ${
                    roomSrc === room.src
                      ? "border-gold text-gold-2"
                      : "border-line text-mute hover:border-gold/50 hover:text-bone"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={room.src} alt="" className="h-7 w-9 rounded-full object-cover" />
                  {room.label}
                </button>
              ))}
            </div>
          </div>

          <aside className="space-y-5 rounded-2xl border border-line bg-lift/45 p-4">
            <div>
              <p className="label">Положение и размер</p>
              <div className="space-y-3">
                <label className="block text-xs text-bone/85">
                  <span className="flex items-center justify-between gap-3">
                    Масштаб
                    <span className="font-semibold text-gold-2">{transform.scale}%</span>
                  </span>
                  <input
                    type="range"
                    min="30"
                    max="180"
                    value={transform.scale}
                    onChange={(e) => setTransform((t) => ({ ...t, scale: Number(e.target.value) }))}
                    className="mt-2 w-full accent-[#C8A45D]"
                  />
                </label>
                <label className="block text-xs text-bone/85">
                  <span className="flex items-center justify-between gap-3">
                    Поворот
                    <span className="font-semibold text-gold-2">{transform.rotation}°</span>
                  </span>
                  <input
                    type="range"
                    min="-30"
                    max="30"
                    value={transform.rotation}
                    onChange={(e) => setTransform((t) => ({ ...t, rotation: Number(e.target.value) }))}
                    className="mt-2 w-full accent-[#C8A45D]"
                  />
                </label>
                <label className="block text-xs text-bone/85">
                  <span className="flex items-center justify-between gap-3">
                    Тень
                    <span className="font-semibold text-gold-2">{transform.shadow}%</span>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={transform.shadow}
                    onChange={(e) => setTransform((t) => ({ ...t, shadow: Number(e.target.value) }))}
                    className="mt-2 w-full accent-[#C8A45D]"
                  />
                </label>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTransform((t) => ({ ...t, flipped: !t.flipped }))}
                  aria-pressed={transform.flipped}
                  className="btn btn-ghost !min-h-10 !px-2 !text-[0.62rem]"
                >
                  <FlipHorizontal2 className="h-4 w-4 text-gold" aria-hidden />
                  Отразить
                </button>
                <button
                  type="button"
                  onClick={() => setTransform(DEFAULT_TRANSFORM)}
                  className="btn btn-ghost !min-h-10 !px-2 !text-[0.62rem]"
                >
                  <RotateCcw className="h-4 w-4 text-gold" aria-hidden />
                  Сбросить
                </button>
              </div>
            </div>

            <div className="border-t border-line/70 pt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="label !mb-0">Отделка</p>
                <p className="text-xs font-semibold text-gold-2">{formatKopecks(price)}</p>
              </div>
              <div className="mt-2 space-y-1.5">
                {product.variants.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setVariantId(item.id)}
                    aria-pressed={variantId === item.id}
                    className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left text-xs transition ${
                      variantId === item.id
                        ? "border-gold bg-gold/10 text-gold-2"
                        : "border-line text-bone/85 hover:border-gold/40"
                    } ${item.inStock ? "" : "opacity-55"}`}
                  >
                    <span
                      aria-hidden
                      className="h-5 w-5 shrink-0 rounded-full border border-line"
                      style={{ backgroundColor: item.colorHex }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{item.name}</span>
                      {!item.inStock ? <span className="block text-[0.62rem] text-mute">нет в наличии</span> : null}
                    </span>
                    {item.priceDelta > 0 ? (
                      <span className="text-[0.62rem] text-mute">+{formatKopecks(item.priceDelta)}</span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>

            {error ? (
              <p className="rounded-xl border border-red-400/40 bg-red-400/10 p-3 text-xs text-red-200" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="button"
              onClick={savePhoto}
              disabled={saveBusy}
              className="btn btn-gold w-full !py-3.5"
            >
              {saveBusy ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-void/30 border-t-void" aria-hidden />
                  Сохраняем…
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden />
                  Сохранить фото
                </>
              )}
            </button>
            <p className="flex items-start gap-2 text-[0.68rem] leading-relaxed text-mute">
              <ImagePlus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden />
              Изображение сохраняется локально в PNG и не отправляется на сервер.
            </p>
          </aside>
        </div>
      </div>
    </Dialog>
  );
}
