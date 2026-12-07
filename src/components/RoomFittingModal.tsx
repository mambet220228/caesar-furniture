"use client";

/* eslint-disable react-hooks/set-state-in-effect -- intentional UI/hydration synchronization */

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  ImagePlus,
  Minus,
  Move,
  Plus,
  RotateCcw,
  RotateCw,
  Upload,
  X,
} from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { useColorizedCutout } from "@/components/ProductCutout";
import { dimensionsLabel, priceForVariant, variantById, type Product } from "@/lib/products";
import { clamp, formatKopecks } from "@/lib/money";

const DEMO_ROOMS = [
  { src: "/images/rooms/living-room.jpg", label: "Гостиная" },
  { src: "/images/rooms/bedroom-room.jpg", label: "Спальня" },
];

const BASE_WIDTH = 68;

const DEFAULT_TRANSFORM = {
  x: 50,
  y: 68,
  scale: 90,
  rotation: 0,
  flipped: false,
  shadow: 60,
};

type Transform = typeof DEFAULT_TRANSFORM;

function initialTransform(product: Product): Transform {
  const scale: Record<Product["category"], number> = {
    sofas: 95,
    armchairs: 82,
    tables: 90,
    lighting: 100,
    decor: 74,
  };
  const y: Record<Product["category"], number> = {
    sofas: 68,
    armchairs: 70,
    tables: 69,
    lighting: 62,
    decor: 71,
  };
  return { ...DEFAULT_TRANSFORM, scale: scale[product.category], y: y[product.category] };
}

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
  const [transform, setTransform] = useState<Transform>(() => initialTransform(product));
  const [showFurniture, setShowFurniture] = useState(true);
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
  const colorizedCutout = useColorizedCutout(product, variantId);
  const cutoutSrc = product.roomImages?.[variantId] ?? colorizedCutout;
  const variant = variantById(product, variantId) ?? product.variants[0];
  const price = priceForVariant(product, variant.id);

  useEffect(() => {
    if (!open) return;
    const initial = product.variants.find((v) => v.inStock) ?? product.variants[0];
    setVariantId(initial.id);
    setTransform(initialTransform(product));
    setShowFurniture(true);
    setError(null);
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
    setTransform(initialTransform(product));
    setShowFurniture(true);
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
    setTransform(initialTransform(product));
    setShowFurniture(true);
    setError(null);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !showFurniture) return;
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

  const onFurnitureKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 5 : 1;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setTransform((current) => ({
      ...current,
      x: clamp(current.x + move[0], 0, 100),
      y: clamp(current.y + move[1], 0, 100),
    }));
  };

  const zoom = (delta: number) => {
    setTransform((current) => ({ ...current, scale: clamp(current.scale + delta, 30, 180) }));
  };

  const rotate = (delta: number) => {
    setTransform((current) => ({ ...current, rotation: clamp(current.rotation + delta, -30, 30) }));
  };

  const savePhoto = async () => {
    const stage = stageRef.current;
    if (!stage || !showFurniture) return;
    setSaveBusy(true);
    setError(null);
    try {
      const [room, furniture] = await Promise.all([loadImage(roomSrc), loadImage(cutoutSrc)]);
      const rect = stage.getBoundingClientRect();
      const width = Math.max(1600, Math.round(rect.width * 2));
      const height = Math.round((width * rect.height) / rect.width);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // Фон комнаты: cover, как в CSS.
      const coverScale = Math.max(width / room.naturalWidth, height / room.naturalHeight);
      const roomWidth = room.naturalWidth * coverScale;
      const roomHeight = room.naturalHeight * coverScale;
      ctx.drawImage(room, (width - roomWidth) / 2, (height - roomHeight) / 2, roomWidth, roomHeight);

      // Мягкая овальная тень.
      const scale = transform.scale / 100;
      const shadowRadius = width * 0.3 * scale;
      ctx.save();
      ctx.translate((transform.x / 100) * width, (transform.y / 100) * height + height * 0.1);
      ctx.scale(1, 0.24);
      ctx.globalAlpha = transform.shadow / 100;
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, shadowRadius);
      gradient.addColorStop(0, "rgba(0,0,0,0.78)");
      gradient.addColorStop(0.55, "rgba(0,0,0,0.38)");
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, shadowRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Мебель.
      const baseWidth = width * (BASE_WIDTH / 100);
      const baseHeight = baseWidth * (furniture.naturalHeight / furniture.naturalWidth);
      const furnitureWidth = baseWidth * scale;
      const furnitureHeight = baseHeight * scale;
      ctx.save();
      ctx.translate((transform.x / 100) * width, (transform.y / 100) * height);
      ctx.rotate((transform.rotation * Math.PI) / 180);
      ctx.scale(transform.flipped ? -1 : 1, 1);
      ctx.drawImage(furniture, -furnitureWidth / 2, -furnitureHeight / 2, furnitureWidth, furnitureHeight);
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
    filter: "drop-shadow(0 22px 18px rgba(0,0,0,0.48)) drop-shadow(0 0 1px rgba(255,255,255,0.28))",
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      label={`Примерить в комнате: ${product.name}`}
      labelledBy={titleId}
      panelClassName="max-h-[94dvh] w-[97vw] max-w-[1500px] overflow-y-auto rounded-3xl bg-stone"
    >
      <div className="p-4 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">Виртуальная примерка</p>
            <h2 id={titleId} className="font-display text-xl font-bold text-bone sm:text-2xl">
              {product.name} в вашей комнате
            </h2>
            <p className="mt-1 text-xs text-mute">
              Мебель уже стоит в сцене. Перетащите её, измените размер и сравните результат.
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

        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_350px]">
          <div className="min-w-0">
            <div
              ref={stageRef}
              className="relative aspect-[4/3] min-h-[300px] w-full touch-none overflow-hidden rounded-2xl border border-gold/20 bg-void sm:min-h-[380px] lg:aspect-[16/10] lg:min-h-[500px]"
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
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(11,11,13,0.22),transparent_28%,transparent_70%,rgba(11,11,13,0.38))]"
              />

              <div className="pointer-events-none absolute left-3 top-3 max-w-[62%] rounded-xl border border-white/10 bg-void/65 px-3 py-2 backdrop-blur-md">
                <p className="text-[0.56rem] font-semibold uppercase tracking-[0.22em] text-gold">
                  Сейчас в комнате
                </p>
                <p className="mt-0.5 truncate text-xs font-semibold text-bone sm:text-sm">{product.name}</p>
                <p className="text-[0.62rem] text-mute">Ш × Г × В: {dimensionsLabel(product)}</p>
              </div>

              <button
                type="button"
                onClick={() => setShowFurniture((value) => !value)}
                aria-pressed={!showFurniture}
                className="absolute right-3 top-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-white/10 bg-void/65 px-3 text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-bone backdrop-blur-md transition hover:border-gold/50 hover:text-gold-2"
              >
                {showFurniture ? (
                  <EyeOff className="h-4 w-4 text-gold" aria-hidden />
                ) : (
                  <Eye className="h-4 w-4 text-gold" aria-hidden />
                )}
                <span className="hidden sm:inline">{showFurniture ? "Без мебели" : "Показать мебель"}</span>
              </button>

              <div
                aria-hidden
                className="pointer-events-none absolute rounded-full opacity-25 mix-blend-screen blur-2xl transition-opacity"
                style={{
                  left: `${transform.x}%`,
                  top: `${transform.y}%`,
                  width: `${58 * (transform.scale / 100)}%`,
                  height: `${34 * (transform.scale / 100)}%`,
                  opacity: showFurniture ? 0.22 : 0,
                  transform: "translate(-50%, -50%)",
                  background: "radial-gradient(ellipse at center, rgba(225,199,133,0.5), transparent 70%)",
                }}
              />

              <div
                aria-hidden
                className="pointer-events-none absolute rounded-full blur-[7px]"
                style={{
                  left: `${transform.x}%`,
                  top: `${transform.y + 10}%`,
                  width: `${54 * (transform.scale / 100)}%`,
                  height: `${11 * (transform.scale / 100)}%`,
                  opacity: showFurniture ? transform.shadow / 100 : 0,
                  transform: "translate(-50%, -50%)",
                  background:
                    "radial-gradient(ellipse at center, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.42) 48%, rgba(0,0,0,0) 74%)",
                }}
              />

              <div
                role="img"
                tabIndex={0}
                aria-label={`${product.name}, отделка ${variant.name}. Перетащите мышью или используйте стрелки.`}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onLostPointerCapture={endDrag}
                onKeyDown={onFurnitureKeyDown}
                onDoubleClick={() => setTransform((current) => ({ ...current, x: 50, y: current.y }))}
                className={`absolute w-[68%] cursor-grab touch-none select-none rounded-[2rem] outline-none transition-opacity duration-200 active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold/70 ${
                  showFurniture ? "opacity-100" : "pointer-events-none opacity-0"
                }`}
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

              <div className="pointer-events-none absolute bottom-3 left-3 hidden items-center gap-1.5 rounded-full bg-void/70 px-2.5 py-1 text-[0.62rem] font-medium text-bone/85 backdrop-blur sm:inline-flex">
                <Move className="h-3.5 w-3.5 text-gold" aria-hidden />
                Перетащите · стрелки тоже работают
              </div>

              <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full border border-white/10 bg-void/75 p-1 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => zoom(-10)}
                  aria-label="Уменьшить мебель"
                  className="grid h-9 w-9 place-items-center rounded-full text-bone transition hover:bg-white/10 hover:text-gold-2"
                >
                  <Minus className="h-4 w-4" aria-hidden />
                </button>
                <span className="min-w-11 text-center text-[0.68rem] font-semibold text-gold-2">
                  {transform.scale}%
                </span>
                <button
                  type="button"
                  onClick={() => zoom(10)}
                  aria-label="Увеличить мебель"
                  className="grid h-9 w-9 place-items-center rounded-full text-bone transition hover:bg-white/10 hover:text-gold-2"
                >
                  <Plus className="h-4 w-4" aria-hidden />
                </button>
                <span className="mx-1 h-5 w-px bg-white/15" aria-hidden />
                <button
                  type="button"
                  onClick={() => rotate(-5)}
                  aria-label="Повернуть влево"
                  className="grid h-9 w-9 place-items-center rounded-full text-bone transition hover:bg-white/10 hover:text-gold-2"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => rotate(5)}
                  aria-label="Повернуть вправо"
                  className="grid h-9 w-9 place-items-center rounded-full text-bone transition hover:bg-white/10 hover:text-gold-2"
                >
                  <RotateCw className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label
                htmlFor={fileId}
                className="btn btn-ghost !min-h-11 cursor-pointer !px-4 !text-[0.66rem]"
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
                  className={`flex min-h-11 items-center gap-2 rounded-full border px-2.5 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.08em] transition ${
                    roomSrc === room.src
                      ? "border-gold text-gold-2"
                      : "border-line text-mute hover:border-gold/50 hover:text-bone"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={room.src} alt="" className="h-8 w-11 rounded-full object-cover" />
                  {room.label}
                </button>
              ))}
            </div>
          </div>

          <aside className="space-y-5 rounded-2xl border border-line bg-lift/45 p-4">
            <div>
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

            <div className="border-t border-line/70 pt-4">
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

              <div className="mt-3 grid grid-cols-3 gap-1.5" aria-label="Быстрое расположение">
                {[
                  { label: "Слева", x: 25 },
                  { label: "Центр", x: 50 },
                  { label: "Справа", x: 75 },
                ].map((item) => (
                  <button
                    key={item.x}
                    type="button"
                    onClick={() => setTransform((t) => ({ ...t, x: item.x }))}
                    className="min-h-9 rounded-lg border border-line px-2 text-[0.62rem] font-semibold uppercase tracking-[0.08em] text-mute transition hover:border-gold/50 hover:text-gold-2"
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTransform((t) => ({ ...t, flipped: !t.flipped }))}
                  aria-pressed={transform.flipped}
                  className="btn btn-ghost !min-h-10 !px-2 !text-[0.6rem]"
                >
                  <FlipHorizontal2 className="h-4 w-4 text-gold" aria-hidden />
                  Отразить
                </button>
                <button
                  type="button"
                  onClick={() => setTransform(initialTransform(product))}
                  className="btn btn-ghost !min-h-10 !px-2 !text-[0.6rem]"
                >
                  <RotateCcw className="h-4 w-4 text-gold" aria-hidden />
                  Сбросить
                </button>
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
              disabled={saveBusy || !showFurniture}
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
            {!showFurniture ? (
              <p className="text-center text-[0.68rem] text-gold-2">Включите мебель, чтобы сохранить примерку.</p>
            ) : null}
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
