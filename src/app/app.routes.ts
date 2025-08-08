import { Routes } from "@angular/router";
import { LayoutComponent } from "./layout/layout/layout.component";
import { MainLayoutComponent } from "./layout/main-layout/main-layout.component";
import { HorizontalLayoutComponent } from "./layout/horizontal-layout/horizontal-layout.component";
import { AuthLayoutComponent } from "./layout/auth-layout/auth-layout.component";
import { AuthGuard } from "./guards/auth.guard";
import { RoleGuard } from "./guards/role.guard";
import { LoginComponent } from "@views/auth/login/login.component";
import { HomeComponent } from "@views/home/home.component";
import { CodeByDniComponent } from "@views/codebydni/codebydni.component";
import { AllEventsComponent } from "@views/allevents/allevents.component";
import { RegisterComponent } from "@views/register/register.component";
import { SoatComponent } from "@views/soat/soat.component";
import { QuestionsComponent } from "@views/questions/questions.component";
import { ProductComponent } from "@views/products/product.component";
import { VehicleComponent } from "@views/vehicles/vehicle.component";
import { NewVehicleComponent } from "@views/new-vehicles/new-vehicle.component";
import { RouletteComponent } from "@views/roulette/roulette.component";
import { VerifyEmailComponent } from "@components/verify-email/verify-email.component";
import { LoginClientComponent } from "@views/auth/loginClient/loginClient.component";
import { RegisterClientComponent } from "@views/auth/registerClient/registerClient.component";
import { ProfileComponent } from "@views/profile/profile.component";

export const routes: Routes = [
  {
    path: "home",
    component: HomeComponent,
  },
  {
    path: "allevents",
    component: AllEventsComponent,
  },
  {
    path: "verifycode",
    component: CodeByDniComponent,
  },
  {
    path: "soat",
    component: SoatComponent,
  },
  {
    path: "questions",
    component: QuestionsComponent,
  },
  {
    path: "product",
    component: ProductComponent,
  },
  {
    path: "used-motorcycles",
    component: VehicleComponent,
  },
  {
    path: "new-motorcycles",
    component: NewVehicleComponent,
  },
  {
    path: "register",
    component: RegisterComponent,
  },
  { path: "roulette", component: RouletteComponent },
  // Redirección inicial

    { path: "profile", component: ProfileComponent },
  {
    path: "",
    redirectTo: "home",
    pathMatch: "full",
  },
  // Layout de autenticación
  {
    path: "",
    component: AuthLayoutComponent,
    children: [
      { path: "admin", component: LoginComponent },
      { path: "login", component: LoginClientComponent },
      { path: "signup", component: RegisterClientComponent },
    ],
  },

  // Layout principal con guardia (permite tanto admin como client)
  {
    path: "",
    component: LayoutComponent,
    canActivate: [AuthGuard],
    children: [
      {
        path: "",
        loadChildren: () =>
          import("./views/views.route").then((mod) => mod.VIEWS_ROUTES),
      },
    ],
  },

  // Vistas del admin (control total)
  {
    path: "",
    component: MainLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    data: { expectedRole: "admin" },
    loadChildren: () =>
      import("./views/layout-pages/layout.route").then(
        (mod) => mod.LAYOUT_ROUTES
      ),
  },

  // Layout horizontal exclusivo del admin
  {
    path: "",
    component: HorizontalLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    data: { expectedRole: "admin" },
    loadChildren: () =>
      import("./views/layout-pages/horizontal/detached.route").then(
        (mod) => mod.HORIZONTAL_ROUTE
      ),
  },

  {
    path: "verify-email",
    component: VerifyEmailComponent,
  },

  // Ruta por defecto (no encontrada)
  {
    path: "**",
    redirectTo: "/home",
  },
];
