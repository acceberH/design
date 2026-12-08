import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";
import "./globals.css";
import BrandFacehash from "@/components/BrandFacehash";
import GlobalDock from "@/components/GlobalDock";
import CaseShell from "@/components/CaseShell";
import Tracker from "@/components/Tracker";

export const metadata: Metadata = {
  title: "Rebecca Huang",
  description: "Product designer & engineer",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
      noarchive: true,
      nosnippet: true,
      noimageindex: true,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet" />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-5CLKL7MLRR"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-5CLKL7MLRR');
          `}
        </Script>
      </head>
      <body className="antialiased" style={{ fontFamily: "'SF Pro Display', 'SF Pro Text', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif" }}>
        <BrandFacehash />
        <GlobalDock />
        <Tracker />
        <CaseShell part="bar" />
        {children}
        <CaseShell part="next" />
<Analytics />
      </body>
    </html>
  );
}
