import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <header className="mb-10">
      <p className="eyebrow mb-2">{eyebrow}</p>
      <h1 className="h-display text-[clamp(1.8rem,4.5vw,2.9rem)]">{title}</h1>
      {description ? (
        <p className="mt-4 max-w-2xl text-[0.95rem] leading-relaxed text-mute">{description}</p>
      ) : null}
    </header>
  );
}

export function DemoBanner({ children }: { children?: ReactNode }) {
  return (
    <div
      className="mb-8 flex items-start gap-3 rounded-2xl border border-gold/30 bg-gold/5 p-4 text-sm leading-relaxed text-gold-2/95"
      role="note"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p>
        {children ??
          "Демонстрационные условия: при запуске настоящего магазина все сроки, тарифы и реквизиты нужно будет заменить на реальные."}
      </p>
    </div>
  );
}

export function InfoSection({
  id,
  title,
  children,
  className = "",
}: {
  id?: string;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-label={title}
      className={`card scroll-mt-28 p-6 sm:p-8 ${className}`}
    >
      <h2 className="font-display text-xl font-bold text-bone">{title}</h2>
      <div className="mt-4 text-[0.9rem] leading-relaxed text-mute">{children}</div>
    </section>
  );
}
