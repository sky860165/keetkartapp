import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import MobileSidebar from "@/components/layout/MobileSidebar";
import { Toaster } from "sonner";
import AppInitializer from "@/components/AppInitializer";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
});

export const metadata: Metadata = {
  title: "Keetkart - India's Most Trusted Online Marketplace",
  description:
    "Shop electronics, fashion, home essentials & more at Keetkart. Best prices, fast delivery, secure payments.",
  keywords: "ecommerce, online shopping, keetkart, india, electronics, fashion",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={plusJakartaSans.className}>
        {/* Bootstraps auth session and cart on every page load */}
        <AppInitializer />
        <Navbar />
        <MobileSidebar />
        <main className="min-h-screen">{children}</main>
        <Footer />
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
