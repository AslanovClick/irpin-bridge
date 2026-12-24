import type { ReactNode } from "react";
import { Inter_Tight, Mulish } from "next/font/google";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { FooterGate } from "@/components/layout/FooterGate";
import { CookieConsent } from "@/components/layout/CookieConsent";
import { Analytics } from "@/components/layout/Analytics";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "700", "900"],
  display: "swap",
});

const mulish = Mulish({
  variable: "--font-mulish",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

/** Каркас сторінок сайту: шрифти, <html>/<body>, шапка, підвал. Спільний для layout і global-not-found */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <html lang="uk" className={`${interTight.variable} ${mulish.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Перейти до змісту
        </a>
        <AnnouncementBar />
        <Header />
        <main id="main">{children}</main>
        <FooterGate>
          <Footer />
        </FooterGate>
        <CookieConsent />
        <Analytics />
      </body>
    </html>
  );
}
