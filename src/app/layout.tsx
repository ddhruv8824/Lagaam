import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Noto_Sans_Devanagari, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { LocaleProvider } from "@/lib/i18n/client";
import { getDictionary } from "@/lib/i18n/server";
import { isLiveMode } from "@/lib/env";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const grotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"], display: "swap" });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-devanagari", subsets: ["devanagari"], weight: ["400", "500", "600", "700"], display: "swap" });
const plex = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["500", "600"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "LAGAAM — Belagaam driving par lagaam", template: "%s · LAGAAM" },
  description: "Citizen-powered road safety platform for Rajasthan. Report dangerous bus driving, track repeated concerns and help authorities act.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://ddhruvvv.tech"),
  openGraph: { title: "LAGAAM", description: "Belagaam driving par lagaam.", type: "website" },
};

export const viewport: Viewport = { themeColor: "#141414", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, t } = await getDictionary();
  const demo = !isLiveMode();
  return (
    <html lang={locale} className={`${inter.variable} ${grotesk.variable} ${devanagari.variable} ${plex.variable} antialiased`}>
      <body className="flex min-h-screen flex-col">
        <LocaleProvider locale={locale}>
          {demo && (
            <div role="note" className="bg-ink px-4 py-2 text-center text-xs font-medium text-signal">
              {t.common.demoBanner}
            </div>
          )}
          <Header />
          <main id="main" className="flex-1">{children}</main>
          <Footer t={t} locale={locale} />
        </LocaleProvider>
      </body>
    </html>
  );
}
