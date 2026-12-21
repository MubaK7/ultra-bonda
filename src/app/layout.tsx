import type { Metadata } from "next";
import { Inter, Playfair_Display, Noto_Sans_Ethiopic, Noto_Serif_Ethiopic } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { isDemoMode } from "@/lib/ai/adapters";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoSerifEthiopic = Noto_Serif_Ethiopic({
  subsets: ["ethiopic"],
  weight: ["400", "600", "700"],
  variable: "--font-noto-serif-ethiopic",
  display: "swap",
});

const notoSansEthiopic = Noto_Sans_Ethiopic({
  subsets: ["ethiopic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-sans-ethiopic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ultra Bonda — Addis Ababa Luxury Fashion & AI 3D Studio",
  description:
    "Curated luxury fashion boutique in Addis Ababa with interactive 3D previews, honest studio photography, Telebirr checkout, and nationwide delivery.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const demoMode = isDemoMode();
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${inter.variable} ${notoSerifEthiopic.variable} ${notoSansEthiopic.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-cream text-ink">
        <AppProvider demoMode={demoMode}>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
