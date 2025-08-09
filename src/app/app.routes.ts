import { Routes } from '@angular/router';

// Layouts
import { LayoutComponent } from './layout/layout/layout.component';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { HorizontalLayoutComponent } from './layout/horizontal-layout/horizontal-layout.component';
import { AuthLayoutComponent } from './layout/auth-layout/auth-layout.component';

// Guards
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';
import { ClientGuard } from './guards/client.guard';

// Públicas
import { HomeComponent } from '@views/home/home.component';
import { AllEventsComponent } from '@views/allevents/allevents.component';
import { CodeByDniComponent } from '@views/codebydni/codebydni.component';
import { RegisterComponent } from '@views/register/register.component';
import { SoatComponent } from '@views/soat/soat.component';
import { QuestionsComponent } from '@views/questions/questions.component';
import { ProductComponent } from '@views/products/product.component';
import { VehicleComponent } from '@views/vehicles/vehicle.component';
import { NewVehicleComponent } from '@views/new-vehicles/new-vehicle.component';
import { RouletteComponent } from '@views/roulette/roulette.component';

// Auth
import { LoginComponent } from '@views/auth/login/login.component';
import { LoginClientComponent } from '@views/auth/loginClient/loginClient.component';
import { RegisterClientComponent } from '@views/auth/registerClient/registerClient.component';
import { VerifyEmailComponent } from '@components/verify-email/verify-email.component';

// Cliente
import { ProfileComponent } from '@views/profile/profile.component';

export const routes: Routes = [
  // ⬅️ Asegura que / redirija a /home inmediatamente
  { path: '', pathMatch: 'full', redirectTo: 'home' },

  // Públicas
  { path: 'home', component: HomeComponent },
  { path: 'allevents', component: AllEventsComponent },
  { path: 'verifycode', component: CodeByDniComponent },
  { path: 'soat', component: SoatComponent },
  { path: 'questions', component: QuestionsComponent },
  { path: 'product', component: ProductComponent },
  { path: 'used-motorcycles', component: VehicleComponent },
  { path: 'new-motorcycles', component: NewVehicleComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'roulette', component: RouletteComponent },

  // Cliente (solo logueado como client)
  { path: 'profile', component: ProfileComponent, canActivate: [ClientGuard] },

  // Auth layout (público)
  {
    path: '',
    component: AuthLayoutComponent,
    children: [
      { path: 'admin', component: LoginComponent },          // login admin
      { path: 'login', component: LoginClientComponent },    // login cliente
      { path: 'signup', component: RegisterClientComponent } // registro cliente
    ],
  },

  // Layout autenticado (cualquier rol) - lazy children
  {
    path: '',
    component: LayoutComponent,
    canActivate: [AuthGuard],
    canActivateChild: [AuthGuard],
    children: [
      {
        path: '',
        loadChildren: () => import('./views/views.route').then(m => m.VIEWS_ROUTES),
        canLoad: [AuthGuard], // evita precarga si no está autenticado
      },
    ],
  },

  // Admin (control total)
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    canActivateChild: [AuthGuard, RoleGuard],
    data: { expectedRole: 'admin' },
    loadChildren: () =>
      import('./views/layout-pages/layout.route').then(m => m.LAYOUT_ROUTES),
    canLoad: [AuthGuard, RoleGuard], // ⬅️ no carga el bundle si no es admin
  },

  // Admin horizontal
  {
    path: '',
    component: HorizontalLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    canActivateChild: [AuthGuard, RoleGuard],
    data: { expectedRole: 'admin' },
    loadChildren: () =>
      import('./views/layout-pages/horizontal/detached.route').then(m => m.HORIZONTAL_ROUTE),
    canLoad: [AuthGuard, RoleGuard], // ⬅️ idem
  },

  // Verify email
  { path: 'verify-email', component: VerifyEmailComponent },

  // 404 → home
  { path: '**', redirectTo: '/home' },
];
