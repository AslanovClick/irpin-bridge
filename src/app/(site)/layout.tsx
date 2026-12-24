import type { Metadata, Viewport } from "next";
import { SITE_URL } from "@/data/site";
import { SiteShell } from "@/components/layout/SiteShell";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "IRPIN BRIDGE — креативна студія, мерч і кастомізація одягу",
    template: "%s — IRPIN BRIDGE",
  },
  description:
    "Креативна студія та соціальне підприємство з Ірпеня: власне виробництво одягу, корпоративний мерч, арт-колаборації з митцями, DTF-друк і машинна вишивка.",
  openGraph: {
    type: "website",
    locale: "uk_UA",
    siteName: "IRPIN BRIDGE",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#111111",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <SiteShell>{children}</SiteShell>
  );
}
