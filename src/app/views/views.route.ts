import type { Route } from "@angular/router";
import { EVENTS_ROUTES } from "@views/events/events.route";
import { USERS_ROUTES } from "@views/users/users.route";
import { TICKET_GENERATOR_ROUTE } from "@views/ticketGenerator/ticketGenerator.route";
import { PRODUCTS_ROUTES } from "@views/products/product.route";
import { USED_VEHICLES_ROUTES } from "@views/vehicles/vehicles.route";
import { NEW_VEHICLES_ROUTES } from "./new-vehicles/new-vehicles.route";

export const VIEWS_ROUTES: Route[] = [
  {
    path: "events",
    children: EVENTS_ROUTES,
  },
  {
    path: "users",
    children: USERS_ROUTES,
  },
  {
    path: "generador",
    children: TICKET_GENERATOR_ROUTE,
  },
  {
    path: "products",
    children: PRODUCTS_ROUTES,
  },
  {
    path: "used-vehicles",
    children: USED_VEHICLES_ROUTES,
  },
  {
    path: "new-vehicles",
    children: NEW_VEHICLES_ROUTES,
  },
];
