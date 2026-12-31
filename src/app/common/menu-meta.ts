export type MenuItemType = {
  key: string;
  label: string;
  isTitle?: boolean;
  icon?: string;
  url?: string;
  badge?: {
    variant: string;
    text: string;
  };
  parentKey?: string;
  isDisabled?: boolean;
  collapsed?: boolean;
  children?: MenuItemType[];
  roles?: string[];
};

export const MENU_ITEMS: MenuItemType[] = [
  {
    key: "home-content",
    label: "Contenido del Home",
    icon: "ri-image-edit-line",
    url: "/home-content",
    roles: ["admin"],
  },
  {
    key: "events",
    label: "Eventos",
    icon: "ri-hand-heart-line",
    url: "/events",
  },
  {
    key: "users",
    label: "Usuarios Generales",
    icon: "ri-group-line",
    url: "/users",
  },
  {
    key: "unvalidated-users",
    label: "Usuarios No Validados",
    icon: "ri-user-forbid-line",
    url: "/unvalidated-users",
  },
  {
    key: "ticket-generator",
    label: "Generador",
    url: "/generador",
    parentKey: "tickets",
    icon: "ri-magic-line",
  },
  {
    key: "products",
    label: "Productos",
    url: "/products",
    icon: "ri-shopping-bag-3-line",
  },
  {
    key: "products-jlo",
    label: "Productos JL Originals",
    url: "/products-jl-originals",
    icon: "ri-shopping-bag-3-line",
  },
  {
    key: "used-vehicles",
    label: "Anuncios Motos Usadas",
    url: "/used-vehicles",
    icon: "ri-motorbike-line",
  },
  {
    key: "new-vehicles",
    label: "Anuncios Motos Nuevas",
    url: "/new-vehicles",
    icon: "ri-motorbike-line",
  },
  {
    key: "plans",
    label: "Planes",
    url: "/plans",
    icon: "ri-file-list-3-line",
  },
  {
    key: "registered-users",
    label: "Usuarios Registrados",
    url: "/registered-users",
    icon: "ri-user-add-line",
  },
  {
    key: "subscribed-users",
    label: "Usuarios Suscritos",
    url: "/subscribed-users",
    icon: "ri-user-star-line",
  },
  {
    key: "subscription-benefits",
    label: "Beneficios de suscripciones",
    url: "/subscription-benefits",
    icon: "ri-gift-line",
    roles: ["admin"],
  },
  {
    key: "qr-validation",
    label: "Validacion de QR",
    url: "/qr-validation",
    icon: "ri-qr-scan-2-line",
  },
];

export const HORIZONTAL_MENU_ITEM: MenuItemType[] = [...MENU_ITEMS];
