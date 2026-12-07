import Link from "next/link";
import { Monogram } from "@/components/Monogram";

export default function NotFound() {
  return (
    <div className="container-app flex flex-col items-center py-24 text-center">
      <Monogram size={64} className="opacity-80" />
      <p className="mt-8 font-display text-6xl font-bold text-gold-2 sm:text-7xl">404</p>
      <h1 className="mt-4 font-display text-2xl font-bold text-bone">
        Такой страницы нет — даже Цезарь её не завоёвывал
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-mute">
        Проверьте адрес или вернитесь в каталог: там точно есть что посмотреть.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/catalog" className="btn btn-gold">
          В каталог
        </Link>
        <Link href="/" className="btn btn-ghost">
          На главную
        </Link>
      </div>
    </div>
  );
}
