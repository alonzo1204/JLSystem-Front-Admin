import {TICKET_GENERATOR_ROUTE} from '@views/ticketGenerator/ticketGenerator.route';
import {TICKET_LIST_ROUTE} from '@views/ticketList/ticketList.route';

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
  {
    key: "tickets",
    label: "Tickets",
    icon: "ri-ticket-line",
    url: "#",
    collapsed: true,
    children: [
      {
        key: "ticket-generator",
        label: "Generador",
        url: "/generador",
        parentKey: "tickets",
        icon: "ri-magic-line",
      },
      {
        key: "ticket-list",
        label: "Listado",
        url: "/lista",
        parentKey: "tickets",
        icon: "ri-list-check",
      },
    ],
  },
];

export const HORIZONTAL_MENU_ITEM: MenuItemType[] = [...MENU_ITEMS];
