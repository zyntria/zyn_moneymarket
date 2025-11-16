import type { Metadata, Viewport } from 'next'
import { Inter, Inter_Tight } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import { WagmiProvider } from '@/components/wagmi-provider'
import './globals.css'

const inter = Inter({ 
  subsets: ["latin"],
  variable: '--font-sans'
});

const interTight = Inter_Tight({ 
  subsets: ["latin"],
  weight: ['500', '600', '700'],
  variable: '--font-heading'
});

export const metadata: Metadata = {
  title: 'Zyn - Institutional Bond Marketplace on ARC Network',
  description: 'Web-based, institutional-grade, on-chain bond marketplace built on the ARC Network',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#0A0F1E',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} ${interTight.variable} font-sans antialiased`} suppressHydrationWarning>
        <WagmiProvider>
          {children}
          <Toaster position="top-right" />
          <Analytics />
        </WagmiProvider>
      </body>
    </html>
  )
}
