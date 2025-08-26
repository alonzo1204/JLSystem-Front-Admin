import { Component, inject, Renderer2, OnDestroy, OnInit } from "@angular/core";
import { Router, RouterModule, NavigationEnd } from "@angular/router";
import { NgClass, NgIf } from "@angular/common";
import { Subject } from "rxjs";
import { filter, takeUntil } from "rxjs/operators";
import { AuthLogoComponent } from "@components/auth-logo.component";
import { currentYear } from "@common/constants";

@Component({
  selector: "app-auth-layout",
  standalone: true,
  imports: [RouterModule, AuthLogoComponent, NgClass, NgIf],
  template: `
    <div class="auth-split" [class.is-register]="isRegister" [class.is-admin]="isAdmin">
      <!-- FLYER -->
      <div
        class="pane pane--flyer d-none d-xl-block"
        [style.backgroundImage]="'url(' + imageSrc + ')'"
        aria-hidden="true"
      >
        <!-- Gradiente del flyer depende del lado -->
        <div *ngIf="!isRegister" class="pane-grad-left"></div>
        <div *ngIf="isRegister" class="pane-grad-right-edge"></div>
      </div>

      <!-- FORM -->
      <div
        class="pane pane--form"
        [style.backgroundImage]="'url(' + bgUrl + ')'"
      >
        <div class="pane-grad-right"></div>

        <div class="form-wrap">
          <!-- LOGIN y ADMIN: router-outlet “crudo” dentro de .login-host -->
          <ng-container *ngIf="isLogin; else nonLoginCard">
            <div class="login-host">
              <router-outlet></router-outlet>
            </div>
          </ng-container>

          <!-- REGISTER / OTRAS: card -->
          <ng-template #nonLoginCard>
            <div class="login-host">
              <div class="auth-card">
                <router-outlet></router-outlet>
              </div>
            </div>
          </ng-template>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /* Contenedor en dos mitades */
    .auth-split{
      display:flex;
      height:100dvh; min-height:100vh; width:100%;
      overflow:hidden;
    }
    .pane{
      position:relative; flex:0 0 auto; min-height:0;
      background-size:cover; background-position:center; background-repeat:no-repeat;
    }
    .pane--flyer{ isolation:isolate; }
    .pane-grad-left{ position:absolute; inset:0;
      background:linear-gradient(90deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 60%);
      pointer-events:none; z-index:0;
    }
    .pane--form{
      isolation:isolate; background-color:#0b0b0e; display:grid; align-items:center;
    }
    .pane-grad-right{ position:absolute; inset:0;
      background:linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,.65) 100%);
      pointer-events:none; z-index:0;
    }
    .form-wrap{
      position:relative; z-index:1; width:100%;
      display:flex; align-items:center; justify-content:center;
      padding:24px clamp(16px, 2.5vw, 40px);
    }
    .login-host{ width:100%; max-width:clamp(320px, 26vw, 420px); margin-inline:auto; }
    .auth-card{
      backdrop-filter:blur(6px);
      background:rgba(255,255,255,.9);
      border:1px solid rgba(255,255,255,.6);
      border-radius:16px; box-shadow:0 10px 30px rgba(0,0,0,.25);
      padding:22px 20px;
    }
    /* Ratios desktop */
    @media (min-width:1200px){
      .auth-split > .pane.pane--flyer{ flex-basis:75%; max-width:75%; }
      .auth-split > .pane.pane--form{  flex-basis:25%; max-width:25%; }
    }
    /* 1440: 65/35 */
    @media (max-width:1440px) and (min-width:1200px){
      .auth-split > .pane.pane--flyer{ flex-basis:65%; max-width:65%; }
      .auth-split > .pane.pane--form{  flex-basis:35%; max-width:35%; }
      .login-host{ max-width:clamp(320px, 24vw, 380px); }
    }
    /* Mobile */
    @media (max-width:1199.98px){
      .pane--flyer{ display:none; }
      .pane--form{ flex-basis:100%; max-width:100%; display:flex;  overflow-y: auto;}
      .form-wrap{ padding:24px;  max-height: 100vh; overflow-y: auto; align-items: flex-start;}
      .login-host{ width:min(420px, 100%); }
    }
    /* Evitar alturas extra del login-hero dentro del layout */
    .auth-split .login-hero{ min-height:auto !important; padding:0 !important; }
    /* Gradiente cuando el flyer está a la derecha (solo register) */
    .pane-grad-right-edge{ position:absolute; inset:0;
      background:linear-gradient(270deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 60%);
      pointer-events:none; z-index:0;
    }
  `],
})
export class AuthLayoutComponent implements OnInit, OnDestroy {
  currentYear = currentYear;

  private renderer = inject(Renderer2);
  private router = inject(Router);
  private destroy$ = new Subject<void>();

  isLogin = false;
  isRegister = false;
  isAdmin = false;             // <-- NUEVO

  /** Imagen del flyer (panel izquierdo) */
  imageSrc = "assets/img-webp/login-flyer.webp";
  imageAlt = "Login";

  /** Fondo exclusivo del panel derecho (form) */
  bgUrl = "assets/img-webp/login-fondo.webp";

  ngOnInit(): void {
    this.renderer.addClass(document.body, "h-100");
    this.updateByRoute(this.router.url);

    this.router.events
      .pipe(filter(ev => ev instanceof NavigationEnd), takeUntil(this.destroy$))
      .subscribe((ev: any) => this.updateByRoute(ev.urlAfterRedirects || ev.url));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.renderer.removeClass(document.body, "h-100");
  }

  private updateByRoute(url: string): void {
    const u = (url || "").toLowerCase();

    const isLogin   = u.includes("/login");
    const isRegister = u.includes("/signup") || u.includes("/register");
    const isAdmin    = u.includes("/admin");            // <-- NUEVO

    // Para la UI del host: admin luce como login (sin card)
    this.isLogin    = isLogin || isAdmin;               // <-- tratar admin como login
    this.isRegister = isRegister;
    this.isAdmin    = isAdmin;

    if (isRegister) {
      // REGISTER
      this.imageSrc = "assets/img-webp/register-flyer.webp";
      this.bgUrl    = "assets/img-webp/login-fondo.webp"; // usa fondo de register si lo tienes
    } else if (isAdmin) {
      // ADMIN (imágenes propias)
      this.imageSrc = "assets/img-webp/FLYER_BN_ADMIN.webp";     // <-- pon aquí tu flyer admin
      this.bgUrl    = "assets/img-webp/login-fondo.webp";     // <-- y su fondo
    } else {
      // LOGIN (default)
      this.imageSrc = "assets/img-webp/login-flyer.webp";
      this.bgUrl    = "assets/img-webp/login-fondo.webp";
    }
  }
}
