import { IBM_Plex_Sans, JetBrains_Mono } from "next/font/google"

import { cn } from "@/lib/utils"

/* Developer-tool pairing: JetBrains Mono for display, IBM Plex Sans for text. */
const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex",
  display: "swap",
})

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  // 700 isn't used with the display font (keep it out of the download).
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
})

/**
 * Defines the font variables (`--font-plex`, `--font-jetbrains`) consumed
 * by `font-text` / `font-display` and, through globals.css, by `font-sans` /
 * `font-mono`. Set on <html> in app/layout.tsx (the only fonts the site
 * loads); wrappers may also apply it, which is harmless.
 */
export const marketingFonts = cn(plex.variable, jetbrains.variable)
