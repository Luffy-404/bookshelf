import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bookshelf — Premium Online Bookstore",
  description: "Discover your next great read. Curated collections of the finest books across every genre, delivered to your door.",
  keywords: ["Bookshelf", "bookstore", "books", "reading", "literature", "online bookstore"],
  authors: [{ name: "Bookshelf" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "Bookshelf — Premium Online Bookstore",
    description: "Discover your next great read. Curated collections of the finest books across every genre.",
    type: "website",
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
        <link rel="preconnect" href="https://covers.openlibrary.org" />
        <link rel="dns-prefetch" href="https://covers.openlibrary.org" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
