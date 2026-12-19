import type { Metadata } from 'next';
import { Kantumruy_Pro, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const kantumruyPro = Kantumruy_Pro({
  subsets: ['khmer', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-kantumruy',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'អាហារដ្ឋាន ចឹកមី - Food POS',
  description: 'ប្រព័ន្ធគ្រប់គ្រងការលក់តាមតុ មុខម្ហូប និងរបាយការណ៍ចំណេញ-ខាត អាហារដ្ឋាន ចឹកមី',
  openGraph: {
    title: 'អាហារដ្ឋាន ចឹកមី - Food POS',
    description: 'ប្រព័ន្ធគ្រប់គ្រងការលក់តាមតុ មុខម្ហូប និងរបាយការណ៍ចំណេញ-ខាត អាហារដ្ឋាន ចឹកមី',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'អាហារដ្ឋាន ចឹកមី - Food POS',
    description: 'ប្រព័ន្ធគ្រប់គ្រងការលក់តាមតុ មុខម្ហូប និងរបាយការណ៍ចំណេញ-ខាត អាហារដ្ឋាន ចឹកមី',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="km"
      className={`dark theme-midnight ${kantumruyPro.variable} ${jetbrainsMono.variable}`}
      data-theme="dark"
      suppressHydrationWarning
    >
      <body className="font-sans antialiased min-h-screen" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
