import type { Metadata, Viewport } from "next";
import { Inter, Sora, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "NyayaFlow — AI-Powered Judicial Scheduling & Citizen Communication",
    template: "%s · NyayaFlow",
  },
  description:
    "Making justice faster, smarter and understandable. AI-powered cause list scheduling, order summarisation and multilingual citizen communication for the Indian judiciary.",
  keywords: ["justice", "judiciary", "cause list", "AI scheduling", "legal technology", "India"],
  authors: [{ name: "NyayaFlow" }],
  openGraph: {
    title: "NyayaFlow — AI-Powered Judicial Scheduling",
    description: "Making justice faster, smarter and understandable.",
    type: "website",
    locale: "en_IN",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a1128",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <body className={`${inter.variable} ${sora.variable} ${jetbrains.variable} antialiased`}>
        <Providers>
          {children}
          <Toaster position="bottom-right" richColors closeButton />
        </Providers>
      </body>
    </html>
  );
}
