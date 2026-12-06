import type { Metadata, Viewport } from "next";
import { Fraunces, Karla, Pinyon_Script } from "next/font/google";

import "./globals.css";

const display = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-display",
  display: "swap",
});

const body = Karla({
  subsets: ["latin", "latin-ext"],
  variable: "--font-body",
  display: "swap",
});

const script = Pinyon_Script({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  variable: "--font-script",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bingo Musical · Generador de cartones",
  description:
    "Convertí una playlist de Spotify en cartones de bingo para imprimir, con las reglas del juego verificadas antes de mandarlos a la impresora.",
};

export const viewport: Viewport = {
  themeColor: "#faf8f4",
  // Lets the pinned action bar reach the bottom edge and pad itself above the home indicator.
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${display.variable} ${body.variable} ${script.variable}`}>
      <body>{children}</body>
    </html>
  );
}
