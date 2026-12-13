import type { Metadata, Viewport } from "next"
import Script from "next/script"
import { Analytics } from "@vercel/analytics/next"

import "./globals.css"
import { GoogleAnalytics } from "@/components/legal/google-analytics"
import { MotionProvider } from "@/components/motion-provider"
import { ThemeProvider } from "@/components/theme-provider"
import { marketingFonts } from "@/lib/marketing/fonts"
import {
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SITE_KEYWORDS,
  category: "technology",
  creator: SITE_NAME,
  publisher: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  formatDetection: { telephone: false, email: false, address: false },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      // Lets Next turn off smooth scrolling during route changes (globals.css
      // enables it for in-page anchors).
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      // One font pairing site-wide: IBM Plex Sans (text, `font-sans`) and
      // JetBrains Mono (display/code, `font-mono`), see lib/marketing/fonts.ts.
      className={cn("antialiased font-sans", marketingFonts)}
    >
      <body>
        {/* Browser page translation (Chrome/Edge "Translate this page",
            Grammarly…) swaps text nodes for its own elements behind React's
            back; React then crashes on insertBefore/removeChild ("The node
            before which the new node is to be inserted is not a child of this
            node"). Make those two calls tolerate a moved node instead of
            throwing (facebook/react#11538). */}
        <Script id="dom-translation-guard" strategy="beforeInteractive">
          {`(function(){if(typeof Node!=="function"||!Node.prototype)return;var r=Node.prototype.removeChild;Node.prototype.removeChild=function(c){if(c.parentNode!==this)return c;return r.apply(this,arguments)};var i=Node.prototype.insertBefore;Node.prototype.insertBefore=function(n,ref){if(ref&&ref.parentNode!==this)return i.call(this,n,null);return i.apply(this,arguments)}})();`}
        </Script>
        <ThemeProvider defaultTheme="dark">
          <MotionProvider>{children}</MotionProvider>
        </ThemeProvider>
        {/* Cookieless, aggregated page views (no consent needed): always on. */}
        <Analytics />
        {/* Google Analytics 4: loads only after opt-in in the cookie banner. */}
        <GoogleAnalytics />
      </body>
    </html>
  )
}
