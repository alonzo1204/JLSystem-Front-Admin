import type { Route } from "@angular/router";
import { EVENTS_ROUTES } from "@views/events/events.route";
import { USERS_ROUTES } from "@views/users/users.route";
import { UNVALIDATED_USERS_ROUTES } from "@views/unvalidated-users/users.route";
import { TICKET_GENERATOR_ROUTE } from "@views/ticketGenerator/ticketGenerator.route";
import { PRODUCTS_ROUTES } from "@views/products/product.route";
import { PRODUCTS_ROUTES_JLO } from "@views/products-jl-originals/product.route";
import { USED_VEHICLES_ROUTES } from "@views/vehicles/vehicles.route";
import { NEW_VEHICLES_ROUTES } from "./new-vehicles/new-vehicles.route";
import { PLANS_ROUTES } from "@views/plans/plans.route";
import { REGISTERED_USERS_ROUTES } from "@views/registered-users/registered-users.route";
import { SUBSCRIBED_USERS_ROUTES } from "@views/subscribed-users/subscribed-users.route";
import { QR_VALIDATION_ROUTES } from "./qr-validation/qr-validation.route";
import { HOME_CONTENT_ROUTES } from "@views/home-content/home-content.route";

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
    path: "unvalidated-users",
    children: UNVALIDATED_USERS_ROUTES,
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
    path: "products-jl-originals",
    children: PRODUCTS_ROUTES_JLO,
  },
  {
    path: "used-vehicles",
    children: USED_VEHICLES_ROUTES,
  },
  {
    path: "vehicle-submissions",
    loadComponent: () =>
      import("@views/vehicle-submissions/vehicle-submissions.component").then(
        (m) => m.VehicleSubmissionsComponent
      ),
    data: { title: "vehicle-submissions" },
  },
  {
    path: "new-vehicles",
    children: NEW_VEHICLES_ROUTES,
  },
  {
    path: "plans",
    children: PLANS_ROUTES,
  },
  {
    path: "registered-users",
    children: REGISTERED_USERS_ROUTES,
  },
  {
    path: "subscribed-users",
    children: SUBSCRIBED_USERS_ROUTES,
  },
  {
    path: "subscription-benefits",
    loadChildren: () =>
      import("@views/subscription-benefits/subscription-benefits.route").then(
        (m) => m.SUBSCRIPTION_BENEFITS_ROUTES
      ),
  },
  {
    path: "qr-validation",
    children: QR_VALIDATION_ROUTES,
  },
  {
    path: "home-content",
    children: HOME_CONTENT_ROUTES,
  },

];
