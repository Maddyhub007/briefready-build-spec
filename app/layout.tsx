import type { Metadata, Viewport } from 'next'
import { DM_Sans, Lora } from 'next/font/google'
import './globals.css'

const sans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans' })
const serif = Lora({ subsets: ['latin'], variable: '--font-lora' })
export const metadata: Metadata = { title: 'BriefReady — Less guessing. Better briefs.', description: 'Turn a vague project request into a clear brief. Quote-backed. Nothing invented.' }
export const viewport: Viewport = { colorScheme: 'light dark', themeColor: '#f5f7f5' }
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className="bg-background"><body className={`${sans.variable} ${serif.variable} font-sans antialiased`}>{children}</body></html>
}
