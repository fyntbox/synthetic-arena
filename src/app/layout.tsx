/**
 * Root Layout - Wraps the entire application
 * 
 * Provides:
 * - Google Fonts (Inter) for modern typography
 * - SimulationProvider for global state management
 * - SEO meta tags
 * - Dark theme class on html element
 */

import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { SimulationProvider } from './hooks/useSimulation';

// Load Inter font with Latin subset for optimal performance
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
  weight: ['400', '500', '600'],
});

// SEO metadata
export const metadata: Metadata = {
  title: 'Synthetic Arena | Multi-Agent UX Simulator',
  description:
    'Simulate user research with AI-generated personas. Generate directional UX insights, conduct virtual interviews, and run focus groups — all powered by AI.',
  keywords: ['UX research', 'AI personas', 'user interviews', 'focus groups', 'product design'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased bg-mesh`} suppressHydrationWarning>
        {/* Global state provider wrapping all pages */}
        <SimulationProvider>
          {children}
        </SimulationProvider>
      </body>
    </html>
  );
}
