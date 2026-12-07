import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AppProviders } from "@/components/providers";
import { Background } from "@/components/Background";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CAESAR FURNITURE — дизайнерская мебель",
    template: "%s — CAESAR FURNITURE",
  },
  description:
    "Демонстрационный магазин дизайнерской мебели CAESAR FURNITURE: диваны, кресла, столы, свет и декор в эстетике чёрного камня и тёплого золота.",
  // Демонстрационный режим: индексация запрещена.
  // Для настоящего запуска замените на { index: true, follow: true }.
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: "CAESAR FURNITURE",
    title: "CAESAR FURNITURE — дизайнерская мебель",
    description: "Чёрный камень, тёплое золото и выразительные формы. Демонстрационный магазин мебели.",
    images: ["/images/rooms/living-room.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0B0B0D",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="flex min-h-dvh flex-col antialiased">
        <a href="#main" className="skip-link">
          Перейти к содержимому
        </a>
        <AppProviders>
          <Background />
          <Header />
          <main id="main" className="relative z-10 flex-1 pt-16 lg:pt-[4.5rem]">
            {children}
          </main>
          <Footer />
        </AppProviders>
      </body>
    </html>
  );
}
