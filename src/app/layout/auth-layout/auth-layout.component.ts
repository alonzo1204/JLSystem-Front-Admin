import {
  Component,
  inject,
  Renderer2,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { NgClass, NgIf } from '@angular/common';
import { Subject } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';
import { AuthLogoComponent } from '@components/auth-logo.component';
import { currentYear } from '@common/constants';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterModule, AuthLogoComponent, NgClass, NgIf],
  template: `
    <div
      class="auth-bg d-flex min-vh-100 justify-content-center align-items-center"
      [style.background-image]="'url(' + bgUrl + ')'"
    >
      <!-- overlay para mejorar contraste -->
      <div class="auth-overlay"></div>

      <div class="row g-0 justify-content-center w-100 m-0 position-relative">
        <!-- Columna formulario -->
        <div
          class="col-xl-4 col-lg-5 col-md-6 d-flex justify-content-center"
          [ngClass]="{ 'order-2': isLogin, 'order-1': !isLogin }"
        >
          <!-- En LOGIN: NO usamos card, para que sólo se vea tu login-hero -->
          <ng-container *ngIf="isLogin; else nonLoginCard">
            <div class="login-host">
              <router-outlet></router-outlet>
            </div>
          </ng-container>

          <!-- En REGISTRO / OTRAS: card con logo -->
          <ng-template #nonLoginCard>
            <div class="card auth-card text-center p-xxl-4 p-3 mb-0" style="width:100%;max-width:420px;">
              <app-auth-logo class="mb-3" />
              <router-outlet></router-outlet>
              <p class="mt-3 mb-0 text-muted small">
                {{ currentYear }} · <span class="fw-semibold">UMBRELLA HUB</span>
              </p>
            </div>
          </ng-template>
        </div>

        <!-- Columna imagen (flyer) -->
        <div
          class="col-xl-8 d-none d-xl-flex"
          [ngClass]="{ 'order-1': isLogin, 'order-2': !isLogin }"
          style="padding:0;height:100vh;"
        >
          <img
            [src]="imageSrc"
            [alt]="imageAlt"
            class="img-fluid w-100 h-100"
            style="object-fit:cover;"
          />
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-bg{
      background-size: cover;
      background-position: center;
      background-repeat: no-repeat;
      position: relative;
      background-color: #000; /* fallback */
    }
    .auth-overlay{
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,.65) 100%);
      pointer-events: none;
    }

    /* Contenedor del login-hero para centrarlo y evitar “doble card” */
    .login-host{
      width: 100%;
      max-width: 420px;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }

    /* Card usada en registro/otras vistas */
    .auth-card{
      backdrop-filter: blur(6px);
      background: rgba(255,255,255,0.9);
      border: 1px solid rgba(255,255,255,0.6);
      border-radius: 16px;
      box-shadow: 0 10px 30px rgba(0,0,0,.25);
    }

    @media (max-width: 1199.98px){
      .col-xl-8{ display: none !important; }
    }
  `]
})
export class AuthLayoutComponent implements OnInit, OnDestroy {
  currentYear = currentYear;

  private renderer = inject(Renderer2);
  private router = inject(Router);
  private destroy$ = new Subject<void>();

  isLogin = false;

  /** Flyer lateral */
  imageSrc = 'assets/img-webp/login-flyer.webp';
  imageAlt = 'Login';

  /** Fondo de la página */
  bgUrl = 'assets/img-webp/login-fondo.webp';

  ngOnInit(): void {
    this.renderer.addClass(document.body, 'h-100');
    this.updateByRoute(this.router.url);

    this.router.events
      .pipe(filter(ev => ev instanceof NavigationEnd), takeUntil(this.destroy$))
      .subscribe((ev: any) => this.updateByRoute(ev.urlAfterRedirects || ev.url));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.renderer.removeClass(document.body, 'h-100');
  }

  private updateByRoute(url: string): void {
    const u = (url || '').toLowerCase();
    const isLogin = u.includes('/login');
    const isRegister = u.includes('/register') || u.includes('/signup');

    this.isLogin = isLogin;

    if (isRegister) {
      // Registro
      this.imageSrc = 'assets/img-webp/register-flyer.webp';
      this.imageAlt = 'Registro';
      this.bgUrl    = 'assets/img-webp/register-fondo.webp'; // si no existe, cámbialo por login-fondo.webp
    } else {
      // Login (default)
      this.imageSrc = 'assets/img-webp/login-flyer.webp';
      this.imageAlt = 'Login';
      this.bgUrl    = 'assets/img-webp/login-fondo.webp';
    }
  }
}
