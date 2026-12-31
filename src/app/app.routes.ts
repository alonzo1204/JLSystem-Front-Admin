import { Routes } from "@angular/router";

// Layouts
import { LayoutComponent } from "./layout/layout/layout.component";
import { MainLayoutComponent } from "./layout/main-layout/main-layout.component";
import { HorizontalLayoutComponent } from "./layout/horizontal-layout/horizontal-layout.component";
import { AuthLayoutComponent } from "./layout/auth-layout/auth-layout.component";

// Guards
import { AuthGuard } from "./guards/auth.guard";
import { RoleGuard } from "./guards/role.guard";
import { ClientGuard } from "./guards/client.guard";

// Públicas
import { HomeComponent } from "@views/home/home.component";
import { AllEventsComponent } from "@views/allevents/allevents.component";
import { RegisterComponent } from "@views/register/register.component";
import { SoatComponent } from "@views/soat/soat.component";
import { QuestionsComponent } from "@views/questions/questions.component";
import { ProductComponent } from "@views/products/product.component";
import { ProductComponentJLO } from "@views/products-jl-originals/product.component";
import { VehicleComponent } from "@views/vehicles/vehicle.component";
import { NewVehicleComponent } from "@views/new-vehicles/new-vehicle.component";
import { RouletteComponent } from "@views/roulette/roulette.component";
import { AllPlansComponent } from "@views/allplans/allplans.component";
import { RegisterPlansComponent } from "@views/registerplans/registerplans.component";

// Auth views
import { LoginComponent } from "@views/auth/login/login.component";
import { LoginClientComponent } from "@views/auth/loginClient/loginClient.component";
import { RegisterClientComponent } from "@views/auth/registerClient/registerClient.component";

// Email verify
import { VerifyEmailComponent } from "@components/verify-email/verify-email.component";
import { ProfileComponent } from "@views/profile/profile.component";
import { TermsAndConditionsComponent } from "@views/terms-and-conditions/terms-and-conditions.component";
import { QrValidationComponent } from "@views/qr-validation/qr-validation.component";
import { ForgotPasswordComponent } from './pages/forgot-password/forgot-password.component';

export const routes: Routes = [
  { path: "", pathMatch: "full", redirectTo: "home" },

  /** Públicas */
  { path: "home", component: HomeComponent },
  { path: "allevents", component: AllEventsComponent },
  { path: "allplans", component: AllPlansComponent },
  // Antigua consulta por DNI: ahora cada cliente ve los suyos con sesión
  { path: "verifycode", redirectTo: () => "/profile?tab=tickets" },
  { path: "soat", component: SoatComponent },
  { path: "questions", component: QuestionsComponent },
  { path: "product", component: ProductComponent },
  { path: "jl-originals", component: ProductComponentJLO },
  { path: "used-motorcycles", component: VehicleComponent },
  { path: "new-motorcycles", component: NewVehicleComponent },
  { path: "register", component: RegisterComponent },
  { path: "roulette", component: RouletteComponent },
  { path: "registerPlans", component: RegisterPlansComponent },
  { path: "terms-and-conditions", component: TermsAndConditionsComponent },
  {
    path: 'forgot-password',
    component: ForgotPasswordComponent
  },

  /** 👇 Verificación de email (debe ir ANTES de los shells con path:'') */
  { path: "verify-email", component: VerifyEmailComponent },
  {
    path: "verify-email/:token",
    component: VerifyEmailComponent,
  } /** Auth (libre) con shell de AuthLayout */,
  {
    path: "login",
    component: AuthLayoutComponent,
    children: [{ path: "", component: LoginClientComponent }],
  },
  {
    path: "signup",
    component: AuthLayoutComponent,
    children: [{ path: "", component: RegisterClientComponent }],
  },
  {
    path: "admin",
    component: AuthLayoutComponent,
    children: [{ path: "", component: LoginComponent }],
  },

  /** Cliente (solo logueado como client) */
  { path: "profile", component: ProfileComponent, canActivate: [ClientGuard] },

  /** Panel: solo administradores */
  {
    path: "",
    component: LayoutComponent,
    data: { roles: ["admin"] },
    canActivate: [AuthGuard],
    canActivateChild: [AuthGuard],
    children: [
      {
        path: "",
        loadChildren: () =>
          import("./views/views.route").then((m) => m.VIEWS_ROUTES),
        canLoad: [AuthGuard],
      },
    ],
  },

  /** Admin */
  {
    path: "",
    component: MainLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    canActivateChild: [AuthGuard, RoleGuard],
    data: { roles: ["admin"] },
    loadChildren: () =>
      import("./views/layout-pages/layout.route").then((m) => m.LAYOUT_ROUTES),
    canLoad: [AuthGuard, RoleGuard],
  },

  /** Admin horizontal */
  {
    path: "",
    component: HorizontalLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    canActivateChild: [AuthGuard, RoleGuard],
    data: { roles: ["admin"] },
    loadChildren: () =>
      import("./views/layout-pages/horizontal/detached.route").then(
        (m) => m.HORIZONTAL_ROUTE
      ),
    canLoad: [AuthGuard, RoleGuard],
  },

  /** 404 */
  { path: "**", redirectTo: "home" },
];
