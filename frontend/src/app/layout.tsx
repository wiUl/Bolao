import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/app/auth/AuthContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FutBolão",
  description: "Crie ligas e dê seus palpites",
  appleWebApp: {
    capable: true,
    title: "FutBolão",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-32x32.ico", sizes: "32x32" },
      { url: "/favicon-16x16.ico", sizes: "16x16" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/futbolao-logo-icone-app.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/futbolao-logo-icone-app.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
  },
  openGraph: {
    title: "FutBolão",
    description: "Crie ligas e dê seus palpites",
    images: [
      {
        url: "/icons/futbolao-logo-card OpenGraph.png",
        width: 1200,
        height: 630,
        alt: "FutBolão",
      },
    ],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
