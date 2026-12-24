import type { Metadata } from "next";
import { SiteShell } from "@/components/layout/SiteShell";
import { SITE_URL } from "@/data/site";
import NotFound from "./(site)/not-found";
import "./(site)/globals.css";

/*
 * 404 для адрес, що не збігаються з жодним маршрутом. Потрібен, бо в застосунку два root layout:
 * сайт (site) і адмінка (payload), — і спільного layout для not-found немає.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Сторінку не знайдено — IRPIN BRIDGE",
  robots: { index: false },
};

export default function GlobalNotFound() {
  return (
    <SiteShell>
      <NotFound />
    </SiteShell>
  );
}
