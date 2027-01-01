export type MenuItemType = {
  key: string;
  label: string;
  icon: string;
  url: string;
  roles?: string[];
};

export type MenuGroupType = {
  key: string;
  label: string;
  icon: string;
  items: MenuItemType[];
};

export const MENU_GROUPS: MenuGroupType[] = [
  {
    key: "raffles",
    label: "Sorteos",
    icon: "ri-ticket-2-line",
    items: [
      { key: "events", label: "Eventos", icon: "ri-calendar-event-line", url: "/events" },
      { key: "unvalidated-users", label: "Usuarios No Validados", icon: "ri-user-forbid-line", url: "/unvalidated-users" },
      { key: "users", label: "Usuarios Generales", icon: "ri-group-line", url: "/users" },
      { key: "generador", label: "Generador", icon: "ri-magic-line", url: "/generador" },
      { key: "qr-validation", label: "Validación de QR", icon: "ri-qr-scan-2-line", url: "/qr-validation" },
    ],
  },
  {
    key: "clients",
    label: "Clientes",
    icon: "ri-user-star-line",
    items: [
      { key: "registered-users", label: "Usuarios Registrados", icon: "ri-user-add-line", url: "/registered-users" },
      { key: "subscribed-users", label: "Usuarios Suscritos", icon: "ri-user-star-line", url: "/subscribed-users" },
      { key: "plans", label: "Planes", icon: "ri-file-list-3-line", url: "/plans" },
      {
        key: "subscription-benefits",
        label: "Beneficios de suscripciones",
        icon: "ri-gift-line",
        url: "/subscription-benefits",
        roles: ["admin"],
      },
    ],
  },
  {
    key: "store",
    label: "Tienda",
    icon: "ri-shopping-bag-3-line",
    items: [
      { key: "products", label: "Productos", icon: "ri-shopping-bag-3-line", url: "/products" },
      { key: "products-jl-originals", label: "Productos JL Originals", icon: "ri-t-shirt-line", url: "/products-jl-originals" },
      { key: "used-vehicles", label: "Anuncios Motos Usadas", icon: "ri-motorbike-line", url: "/used-vehicles" },
      { key: "vehicle-submissions", label: "Motos por Aprobar", icon: "ri-checkbox-circle-line", url: "/vehicle-submissions" },
      { key: "new-vehicles", label: "Anuncios Motos Nuevas", icon: "ri-motorbike-line", url: "/new-vehicles" },
    ],
  },
  {
    key: "web",
    label: "Web",
    icon: "ri-global-line",
    items: [
      { key: "home-content", label: "Contenido del Home", icon: "ri-image-edit-line", url: "/home-content", roles: ["admin"] },
    ],
  },
];

export const MENU_ITEMS: MenuItemType[] = MENU_GROUPS.flatMap((group) => group.items);
