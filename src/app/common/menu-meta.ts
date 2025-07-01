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
    key: "home",
    label: "Home",
    icon: "ri-home-line",
    url: "/home",
  },
  {
    key: "events",
    label: "Eventos",
    icon: "ri-hand-heart-line",
    url: "/events",
  },
  {
    key: "users",
    label: "Usuarios",
    icon: "ri-group-line",
    url: "/users",
  },
];

export const HORIZONTAL_MENU_ITEM: MenuItemType[] = [...MENU_ITEMS];
