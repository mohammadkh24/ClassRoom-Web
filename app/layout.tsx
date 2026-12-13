import type { Metadata } from 'next';
import './globals.css';
import Providers from './providers';
export const metadata: Metadata = { title: 'کلاس‌روم | جلسه‌های آنلاین', description: 'فضایی ساده و حرفه‌ای برای جلسه‌های آنلاین' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="fa" dir="rtl"><body><Providers>{children}</Providers></body></html>; }
