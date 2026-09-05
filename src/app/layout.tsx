import type { Metadata } from "next";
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
  title: "Music Bingo",
  description:
    "Turn a Spotify playlist into printable bingo cards, with the fairness rules checked before they reach the printer.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${script.variable}`}>
      <body>{children}</body>
    </html>
  );
}
