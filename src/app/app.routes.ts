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

// Auth views (componentes de formularios)
import { LoginComponent } from '@views/auth/login/login.component'; // admin login
import { LoginClientComponent } from '@views/auth/loginClient/loginClient.component';
import { RegisterClientComponent } from '@views/auth/registerClient/registerClient.component';

import { VerifyEmailComponent } from '@components/verify-email/verify-email.component';

// Cliente
import { ProfileComponent } from '@views/profile/profile.component';
import {AllPlansComponent} from '@views/allplans/allplans.component';
import {RegisterPlansComponent} from '@views/registerplans/registerplans.component';

export const routes: Routes = [
  /** Redirect raíz */
  { path: '', pathMatch: 'full', redirectTo: 'home' },

  /** Públicas */
  { path: 'home', component: HomeComponent },
  { path: 'allevents', component: AllEventsComponent },
  { path: 'allplans', component: AllPlansComponent },
  { path: 'verifycode', component: CodeByDniComponent },
  { path: 'soat', component: SoatComponent },
  { path: 'questions', component: QuestionsComponent },
  { path: 'product', component: ProductComponent },
  { path: 'used-motorcycles', component: VehicleComponent },
  { path: 'new-motorcycles', component: NewVehicleComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'roulette', component: RouletteComponent },
  { path: 'registerPlans', component: RegisterPlansComponent},
  /** Auth (libre) con shell de AuthLayout */
  {
    path: 'login',
    component: AuthLayoutComponent,
    children: [{ path: '', component: LoginClientComponent }],
  },
  {
    path: 'signup',
    component: AuthLayoutComponent,
    children: [{ path: '', component: RegisterClientComponent }],
  },
  {
    path: 'admin',
    component: AuthLayoutComponent,
    children: [{ path: '', component: LoginComponent }],
  },

  /** Cliente (solo logueado como client) */
  { path: 'profile', component: ProfileComponent, canActivate: [ClientGuard] },

  /** Layout autenticado (cualquier rol) con lazy children */
  {
    path: '',
    component: LayoutComponent,
    canActivate: [AuthGuard],
    canActivateChild: [AuthGuard],
    children: [
      {
        path: '',
        loadChildren: () =>
          import('./views/views.route').then(m => m.VIEWS_ROUTES),
        canLoad: [AuthGuard], // evita cargar si no hay sesión
      },
    ],
  },

  /** Admin (control total) */
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    canActivateChild: [AuthGuard, RoleGuard],
    data: { roles: ['admin'] }, // o expectedRole: 'admin'
    loadChildren: () =>
      import('./views/layout-pages/layout.route').then(m => m.LAYOUT_ROUTES),
    canLoad: [AuthGuard, RoleGuard], // no descarga el bundle si no es admin
  },

  /** Admin horizontal (exclusivo) */
  {
    path: '',
    component: HorizontalLayoutComponent,
    canActivate: [AuthGuard, RoleGuard],
    canActivateChild: [AuthGuard, RoleGuard],
    data: { roles: ['admin'] },
    loadChildren: () =>
      import('./views/layout-pages/horizontal/detached.route').then(
        m => m.HORIZONTAL_ROUTE
      ),
    canLoad: [AuthGuard, RoleGuard],
  },

  /** Verificación de email */
  { path: 'verify-email', component: VerifyEmailComponent },

  /** 404 → home */
  { path: '**', redirectTo: '/home' },
];
