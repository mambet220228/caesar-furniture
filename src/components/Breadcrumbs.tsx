import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface Crumb {
  href?: string;
  label: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Хлебные крошки" className="mb-5">
      <ol className="flex flex-wrap items-center gap-1.5 text-[0.8rem] text-mute">
        <li>
          <Link href="/" className="transition hover:text-gold-2">
            Главная
          </Link>
        </li>
        {items.map((c, i) => (
          <li key={`${c.label}-${i}`} className="flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 text-line" aria-hidden />
            {c.href ? (
              <Link href={c.href} className="transition hover:text-gold-2">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-bone/85">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
