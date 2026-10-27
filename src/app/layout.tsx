/**
 * Root Layout - Wraps the entire application
 * 
 * Provides:
 * - Self-hosted Inter for modern typography
 * - SimulationProvider for global state management
 * - SEO meta tags
 * - Dark theme class on html element
 */

import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { SimulationProvider } from './hooks/useSimulation';
import { ThemeProvider } from './hooks/useTheme';

// Self-hosted Inter — next/font/google silently dropped to an Arial fallback
// whenever the Google Fonts download failed, so the woff2 files live in app/fonts.
// 400/500/600 only, on purpose: headings and titles never go heavier than semibold.
const inter = localFont({
 display: 'swap',
 variable: '--font-inter',
 src: [
  { path: './fonts/inter-latin-400.woff2', weight: '400', style: 'normal' },
  { path: './fonts/inter-latin-500.woff2', weight: '500', style: 'normal' },
  { path: './fonts/inter-latin-600.woff2', weight: '600', style: 'normal' },
 ],
});

// SEO metadata
export const metadata: Metadata = {
 title: 'Synex Flow | Multi-Agent UX Simulator',
 description:
 'Simulate user research with AI-generated personas and conduct virtual interviews — all powered by AI.',
 keywords: ['UX research', 'AI personas', 'user interviews', 'product design'],
};

export const viewport: Viewport = {
 width: 'device-width',
 initialScale: 1,
 maximumScale: 1,
 themeColor: '#0a0a0a',
};

export default function RootLayout({
 children,
}: Readonly<{
 children: React.ReactNode;
}>) {
 return (
 <html lang="en" suppressHydrationWarning>
 <head>
 <script
 dangerouslySetInnerHTML={{
 __html: `
 (function() {
 try {
 var theme = localStorage.getItem('sa-theme');
 var root = document.documentElement;
 if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
 root.classList.add('dark');
 } else {
 root.classList.add('light');
 }
 } catch (e) {}
 })();
 `,
 }}
 />
 </head>
 <body className={`${inter.variable} font-sans antialiased bg-mesh`} suppressHydrationWarning>
 {/* Global state provider wrapping all pages */}
 <ThemeProvider>
 <SimulationProvider>
 {children}
 </SimulationProvider>
 </ThemeProvider>
 </body>
 </html>
 );
}


