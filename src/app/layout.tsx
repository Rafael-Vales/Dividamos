import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Dividamos — Divide gastos, no amistades",
  description: "Crea juntadas, divide gastos y comparte el resumen por WhatsApp.",
  applicationName: "Dividamos",
  keywords: [
    "dividamos",
    "dividamos mdp",
    "dividamosmdp",
    "dividir gastos",
    "gastos compartidos",
    "juntadas",
    "resumen de gastos",
    "split bill",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Dividamos — Divide gastos, no amistades",
    description: "Crea juntadas, divide gastos y comparte el resumen por WhatsApp.",
    url: "/",
    siteName: "Dividamos",
    locale: "es_AR",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Dividamos — Divide gastos, no amistades",
    description: "Crea juntadas, divide gastos y comparte el resumen por WhatsApp.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[var(--background)] text-[var(--foreground)]`}
      >
        {children}
        <Analytics />
      </body>
    </html>
  );
}
