import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = { title: 'Greenscape Pro | Proposal Copilot', description: 'Turn site-walk notes into reviewable landscape proposals with humans in control.', generator: 'v0.app' }
export const viewport: Viewport = { colorScheme: 'light', themeColor: '#f6f8f5', userScalable: false }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className="bg-background"><body className="antialiased">{children}{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
