const rubFormatter = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

/** Все денежные значения в приложении хранятся в копейках (целые числа). */
export function formatKopecks(kopecks: number): string {
  if (!Number.isFinite(kopecks)) return rubFormatter.format(0);
  return rubFormatter.format(Math.round(kopecks) / 100);
}

export function rublesToKopecks(rubles: number): number {
  return Math.round(rubles * 100);
}

export function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
