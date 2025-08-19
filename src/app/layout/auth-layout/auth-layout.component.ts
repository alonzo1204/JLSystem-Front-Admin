import {
  Component,
  inject,
  Renderer2,
  type OnDestroy,
  type OnInit,
} from '@angular/core'
import {Router, RouterModule} from '@angular/router'
import { currentYear } from '@common/constants'
import { AuthLogoComponent } from '@components/auth-logo.component'
import {NgClass} from '@angular/common';


@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterModule, AuthLogoComponent, NgClass],
  template: `
    <div class="auth-bg d-flex min-vh-100 justify-content-center align-items-center">
      <div class="row g-0 justify-content-center w-100 m-0">

        <!-- Columna formulario -->
        <div
          class="col-xl-4 col-lg-5 col-md-6 d-flex justify-content-center"
          [ngClass]="{'order-2': isLogin, 'order-1': !isLogin}"
        >
          <div class="card overflow-hidden text-center h-100 p-xxl-4 p-3 mb-0" style="width: 100%; max-width: 420px;">
            <app-auth-logo class="mb-3" />
            <router-outlet></router-outlet>
            <p class="mt-auto mb-0">
              {{ currentYear }} - By
              <span class="fw-bold text-decoration-underline text-uppercase text-reset fs-12">UMBRELLA HUB</span>
            </p>
          </div>
        </div>

        <!-- Columna imagen -->
        <div
          class="col-xl-8 d-none d-xl-flex"
          [ngClass]="{'order-1': isLogin, 'order-2': !isLogin}"
          style="padding:0; height:100vh;"
        >
          <img
            src="assets/img-webp/Flyer_10_SUBSCRIBETE_-Recuperado_2.png"
            alt="Auth Image"
            class="img-fluid w-100 h-100"
            style="object-fit: cover;"
          >
        </div>

      </div>
    </div>
  `,
  styles: [`
    .auth-bg {
      background-color: #000; /* Fondo negro */
    }
    @media (max-width: 1199.98px) {
      .col-xl-8 {
        display: none !important; /* Oculta la imagen en pantallas pequeñas */
      }
    }
  `]
})
export class AuthLayoutComponent implements OnInit, OnDestroy {
  currentYear = currentYear;
  private renderer = inject(Renderer2);
  private router = inject(Router);

  isLogin = false;

  ngOnInit(): void {
    this.renderer.addClass(document.body, 'h-100');
    this.checkRoute();
    this.router.events.subscribe(() => this.checkRoute());
  }

  ngOnDestroy(): void {
    this.renderer.removeClass(document.body, 'h-100');
  }

  private checkRoute() {
    this.isLogin = this.router.url.includes('/login');
  }
}
