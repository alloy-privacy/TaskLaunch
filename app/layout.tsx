import type { Metadata } from 'next';
import { Manrope, DM_Sans, JetBrains_Mono, Noto_Sans_Ethiopic } from 'next/font/google';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
});

const notoEthiopic = Noto_Sans_Ethiopic({
  subsets: ['ethiopic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ethiopic',
});

export const metadata: Metadata = {
  title: 'Kinetix DocuStudio',
  description:
    'Autonomous documentary motion graphics and video-as-code production engine built on Remotion and Next.js.',
  openGraph: {
    title: 'Kinetix DocuStudio',
    description:
      'Autonomous documentary motion graphics and video-as-code production engine built on Remotion and Next.js.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kinetix DocuStudio',
    description:
      'Autonomous documentary motion graphics and video-as-code production engine built on Remotion and Next.js.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${dmSans.variable} ${jetbrainsMono.variable} ${notoEthiopic.variable} dark`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#090C12] text-slate-100 antialiased font-[family-name:var(--font-body),var(--font-ethiopic),sans-serif] selection:bg-sky-500/30 selection:text-sky-100"
      >
        {children}
      </body>
    </html>
  );
}
