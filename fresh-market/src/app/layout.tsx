import type { Metadata } from 'next';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { StoreProvider } from '@/components/store-context';
import { STORE_CONFIG } from '@/lib/store-settings';
export const metadata: Metadata = { title: `${STORE_CONFIG.name} — ${STORE_CONFIG.descriptor.toLowerCase()}`, description: 'Хорошие продукты рядом. Демонстрационный интернет-магазин для учебной практики.', robots: { index: false, follow: false } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="ru"><body><StoreProvider><Header/><main>{children}</main><Footer/></StoreProvider></body></html>; }
