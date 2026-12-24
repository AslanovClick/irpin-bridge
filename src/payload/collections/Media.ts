import type { CollectionConfig } from "payload";
import { isAdminOrManager } from "../access";

/** Публічні зображення сайту. Файли лежать у MEDIA_DIR — у Dokploy це постійний том /app/media */
export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Медіафайл", plural: "Медіа" },
  access: {
    read: () => true,
    create: isAdminOrManager,
    update: isAdminOrManager,
    delete: isAdminOrManager,
  },
  upload: {
    staticDir: process.env.MEDIA_DIR || "media",
    mimeTypes: ["image/*"],
  },
  fields: [
    {
      name: "alt",
      type: "text",
      label: "Опис зображення (alt)",
      required: true,
      admin: { description: "Що зображено — для незрячих користувачів і пошуковиків" },
    },
  ],
};
