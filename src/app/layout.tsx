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
import { ThemeProvider } from './hooks/useTheme';

// Load Inter font with Latin subset for optimal performance
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
  weight: ['400', '500', '600'],
});

// SEO metadata
export const metadata: Metadata = {
  title: 'Synthetic Experience | Multi-Agent UX Simulator',
  description:
    'Simulate user research with AI-generated personas and conduct virtual interviews — all powered by AI.',
  keywords: ['UX research', 'AI personas', 'user interviews', 'product design'],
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
