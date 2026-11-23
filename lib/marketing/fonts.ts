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
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains",
  display: "swap",
})

/**
 * Defines the marketing font variables (`--font-plex`, `--font-jetbrains`)
 * consumed by the `font-text` / `font-display` utilities. Apply to the layout
 * wrapper and to anything portalled outside it (e.g. the mobile sheet).
 */
export const marketingFonts = cn(plex.variable, jetbrains.variable)
