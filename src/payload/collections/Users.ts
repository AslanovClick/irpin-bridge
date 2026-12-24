import type { CollectionConfig } from "payload";
import { firstUserRoles, hasRole, isAdmin, isAdminFieldLevel, type Role } from "../access";

type Viewer = { id: number | string; roles?: Role[] | null } | null | undefined;

export const Users: CollectionConfig = {
  slug: "users",
  labels: { singular: "Користувач", plural: "Користувачі" },
  auth: true,
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "name", "roles"],
    hidden: ({ user }) => !hasRole(user as Viewer, "admin"),
  },
  access: {
    // Адміністратор бачить і змінює всіх, менеджер — лише себе
    read: ({ req }) => {
      const user = req.user as Viewer;
      if (hasRole(user, "admin")) return true;
      return user ? { id: { equals: user.id } } : false;
    },
    update: ({ req }) => {
      const user = req.user as Viewer;
      if (hasRole(user, "admin")) return true;
      return user ? { id: { equals: user.id } } : false;
    },
    create: isAdmin,
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation === "create") {
          const { totalDocs } = await req.payload.count({ collection: "users", req });
          data.roles = firstUserRoles(totalDocs, data.roles as Role[] | undefined);
        }
        return data;
      },
    ],
  },
  fields: [
    { name: "name", type: "text", label: "Імʼя" },
    {
      name: "roles",
      type: "select",
      label: "Ролі",
      hasMany: true,
      required: true,
      saveToJWT: true,
      defaultValue: ["manager"],
      options: [
        { label: "Адміністратор", value: "admin" },
        { label: "Менеджер", value: "manager" },
      ],
      access: { create: isAdminFieldLevel, update: isAdminFieldLevel },
    },
  ],
};
