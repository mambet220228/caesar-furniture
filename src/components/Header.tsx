"use client";

/* eslint-disable react-hooks/set-state-in-effect -- intentional UI/hydration synchronization */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Heart, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { useCart, useCatalog, useFavorites } from "@/components/providers";
import { Dialog } from "@/components/ui/Dialog";
import { Monogram } from "@/components/Monogram";
import { SearchOverlay } from "@/components/SearchOverlay";

import { COMPANY } from "@/lib/company";

const NAV = [
  { href: "/catalog", label: "Каталог" },
  { href: "/catalog?new=1", label: "Новинки" },
  { href: "/delivery", label: "Доставка" },
  { href: "/promotions", label: "Акции" },
  { href: "/about", label: "О бренде" },
  { href: "/contacts", label: "Контакты" },
];

function CountBadge({ value, show }: { value: number; show: boolean }) {
  if (!show || value <= 0) return null;
  return (
    <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-void">
      {value > 99 ? "99+" : value}
    </span>
  );
}

export function Header() {
  const pathname = usePathname();
  const cart = useCart();
  const fav = useFavorites();
  const { categories } = useCatalog();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { user?: { fullName?: string; role?: string } | null }) => {
        if (active) {
          setUserName(data.user?.fullName ?? null);
          setUserRole(data.user?.role ?? null);
        }
      })
      .catch(() => {
        if (active) {
          setUserName(null);
          setUserRole(null);
        }
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (href: string) => {
    const base = href.split("?")[0];
    if (base === "/catalog") return pathname === "/catalog" || pathname.startsWith("/catalog/");
    return pathname === base;
  };

  const accountHref = userRole === "admin" ? "/admin" : "/account";
  const accountLabel = userRole === "admin" ? "Админ-панель" : "Личный кабинет";

  const iconBtn =
    "relative grid h-11 w-11 place-items-center rounded-full text-bone/90 transition hover:text-gold-2 hover:bg-lift/70";

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "border-b border-line/80 bg-void/85 backdrop-blur-xl"
            : "border-b border-transparent bg-gradient-to-b from-void/80 to-transparent"
        }`}
      >
        <div className="container-app flex h-16 items-center gap-3 lg:h-[4.5rem]">
          <button
            type="button"
            className={`${iconBtn} -ml-2 lg:hidden`}
            aria-label="Открыть меню"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>

          <Link
            href="/"
            className="group flex items-center gap-2.5"
            aria-label="CAESAR FURNITURE — на главную"
          >
            <Monogram size={34} className="shrink-0 transition-transform duration-500 group-hover:rotate-[8deg]" />
            <span className="leading-none">
              <span className="block font-display text-[1.05rem] font-bold tracking-[0.18em] text-bone">
                CAESAR
              </span>
              <span className="mt-1 block text-[0.5rem] font-semibold tracking-[0.34em] text-gold">
                FURNITURE
              </span>
            </span>
          </Link>

          <nav aria-label="Основная навигация" className="ml-8 hidden lg:block">
            <ul className="flex items-center gap-7">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`relative text-[0.82rem] font-medium tracking-wide transition-colors ${
                      isActive(item.href) ? "text-gold-2" : "text-bone/75 hover:text-bone"
                    }`}
                  >
                    {item.label}
                    {isActive(item.href) ? (
                      <span className="absolute -bottom-[1.35rem] left-0 h-px w-full bg-gold" aria-hidden />
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <Link
              href={accountHref}
              className={iconBtn}
              aria-label={userName ? `${accountLabel}: ${userName}` : "Войти в личный кабинет"}
              title={userName ? `${accountLabel}: ${userName}` : "Войти"}
            >
              <UserRound className="h-5 w-5" aria-hidden />
            </Link>
            <button
              type="button"
              className={iconBtn}
              aria-label="Поиск по каталогу"
              onClick={() => setSearchOpen(true)}
            >
              <Search className="h-5 w-5" aria-hidden />
            </button>
            <Link href="/favorites" className={iconBtn} aria-label={`Избранное${fav.ready && fav.ids.length ? `, товаров: ${fav.ids.length}` : ""}`}>
              <Heart className="h-5 w-5" aria-hidden />
              <CountBadge value={fav.ids.length} show={fav.ready} />
            </Link>
            <Link href="/cart" className={iconBtn} aria-label={`Корзина${cart.ready && cart.count ? `, товаров: ${cart.count}` : ""}`}>
              <ShoppingBag className="h-5 w-5" aria-hidden />
              <CountBadge value={cart.count} show={cart.ready} />
            </Link>
          </div>
        </div>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />

      <Dialog
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        label="Меню"
        variant="side"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <span className="flex items-center gap-2">
              <Monogram size={30} />
              <span className="font-display text-sm font-bold tracking-[0.14em]">CAESAR <span className="text-gold">FURNITURE</span></span>
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Закрыть меню"
              className="grid h-10 w-10 place-items-center rounded-full text-mute transition hover:bg-lift hover:text-bone"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <nav aria-label="Мобильная навигация" className="flex-1 overflow-y-auto px-5 py-6">
            <ul className="space-y-1">
              {NAV.map((item, i) => (
                <li key={item.href} className="anim-rise" style={{ animationDelay: `${0.05 + i * 0.05}s` }}>
                  <Link
                    href={item.href}
                    className="block rounded-lg px-3 py-3 font-display text-2xl font-semibold text-bone transition hover:bg-lift hover:text-gold-2"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href={accountHref}
              className="mt-3 flex items-center gap-2 rounded-lg border border-gold/30 bg-gold/5 px-3 py-3 text-sm font-semibold text-gold-2 transition hover:bg-gold/10"
            >
              <UserRound className="h-4 w-4" aria-hidden />
              {userName ? accountLabel : "Войти / Зарегистрироваться"}
            </Link>
            <hr className="gold-hr my-6" />
            <p className="label px-3">Категории</p>
            <ul className="space-y-0.5">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/catalog/${c.id}`}
                    className="block rounded-lg px-3 py-2.5 text-[0.95rem] text-bone/80 transition hover:bg-lift hover:text-gold-2"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <p className="text-xs leading-relaxed text-mute">
              {COMPANY.shortAddress} · {COMPANY.hours}
            </p>
          </div>
        </div>
      </Dialog>
    </>
  );
}
