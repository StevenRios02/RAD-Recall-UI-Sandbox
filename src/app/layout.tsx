import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/Geist-Variable.woff2",
  display: "swap",
  variable: "--font-geist-sans",
  weight: "100 900",
  style: "normal",
  preload: true,
  adjustFontFallback: "Arial",
});

const geistMono = localFont({
  src: "./fonts/GeistMono-Variable.woff2",
  display: "swap",
  variable: "--font-geist-mono",
  weight: "100 900",
  style: "normal",
  preload: true,
  adjustFontFallback: "Arial",
});

export const metadata: Metadata = {
  title: "RAD Recall | Registry Study Space",
  description: "Build confidence for the radiography registry, one focused study session at a time.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
