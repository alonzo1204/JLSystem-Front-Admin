import { Route } from "@angular/router";
import { AuthGuard } from "@/app/guards/auth.guard";
import { RoleGuard } from "@/app/guards/role.guard";

export const SUBSCRIPTION_BENEFITS_ROUTES: Route[] = [
  {
    path: "",
    canActivate: [AuthGuard, RoleGuard],
    // Al cambiar de pestaña vuelve a comprobar que la sesión no venció
    canActivateChild: [AuthGuard],
    data: { roles: ["admin"] },
    loadComponent: () =>
      import("./subscription-benefits.component").then(
        (m) => m.SubscriptionBenefitsComponent
      ),
    children: [
      { path: "", pathMatch: "full", redirectTo: "dashboard" },
      {
        path: "dashboard",
        loadComponent: () =>
          import("./pages/benefits-dashboard.component").then(
            (m) => m.BenefitsDashboardComponent
          ),
      },
      {
        path: "purchases",
        loadComponent: () =>
          import("./pages/benefits-purchases.component").then(
            (m) => m.BenefitsPurchasesComponent
          ),
      },
      {
        path: "reprocess",
        loadComponent: () =>
          import("./pages/benefits-reprocess.component").then(
            (m) => m.BenefitsReprocessComponent
          ),
      },
      {
        path: "tasks",
        loadComponent: () =>
          import("./pages/benefits-tasks.component").then(
            (m) => m.BenefitsTasksComponent
          ),
      },
      {
        path: "reviews",
        loadComponent: () =>
          import("./pages/benefits-reviews.component").then(
            (m) => m.BenefitsReviewsComponent
          ),
      },
      {
        path: "notifications",
        loadComponent: () =>
          import("./pages/benefits-notifications.component").then(
            (m) => m.BenefitsNotificationsComponent
          ),
      },
      {
        path: "audits",
        loadComponent: () =>
          import("./pages/benefits-audits.component").then(
            (m) => m.BenefitsAuditsComponent
          ),
      },
      {
        path: "event",
        loadComponent: () =>
          import("./pages/benefits-event.component").then(
            (m) => m.BenefitsEventComponent
          ),
      },
    ],
  },
];
