import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: {
    // 404 для неіснуючих адрес: два root layout (сайт і адмінка), див. src/app/global-not-found.tsx
    globalNotFound: true,
  },
  images: {
    // AVIF — найменші файли для сучасних браузерів, WebP — запасний варіант
    formats: ["image/avif", "image/webp"],
  },
};

export default withPayload(nextConfig);
