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
    <div
      class="auth-split"
      [class.is-register]="isRegister"
      [class.is-admin]="isAdmin"
      [class.original-flyer]="showOriginalFlyer"
      [class.original-form]="showOriginalForm"
      [style.--formBg]="'url(' + bgUrl + ')'"
    >
      <!-- FLYER -->
      <div
        class="pane pane--flyer d-none d-xl-block"
        [style.backgroundImage]="'url(' + imageSrc + ')'"
        aria-hidden="true"
      >
        <div *ngIf="!isRegister" class="pane-grad-left"></div>
        <div *ngIf="isRegister" class="pane-grad-right-edge"></div>
      </div>

      <!-- FORM -->
      <div class="pane pane--form">
        <div class="pane-grad-right"></div>

        <div class="form-wrap">
          <ng-container *ngIf="isLogin; else nonLoginCard">
            <div class="login-host"><router-outlet></router-outlet></div>
          </ng-container>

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

  styles: [
    `
      /* ===== Layout raíz ===== */
      .auth-split {
        position: relative;
        display: flex;
        height: 100dvh;
        min-height: 100vh;
        width: 100%;
        overflow: hidden;
      }

      /* Fondo del panel derecho se pinta aquí (sin duplicarlo en .pane--form) */
      .auth-split::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background-image: var(--formBg);
        background-repeat: no-repeat;
        background-size: cover; /* RELLENA */
        background-position: right center; /* login/admin: anclado a la derecha */
      }
      .auth-split.is-register::after {
        background-position: left center; /* register: anclado a la izquierda */
      }
      /* Mostrar fondo COMPLETO (contain) cuando quieras */
      .auth-split.original-form::after {
        background-size: contain;
        background-position: center center;
        background-color: #0b0b0e; /* color detrás si hay bandas */
      }

      /* ===== Panes ===== */
      .pane {
        position: relative;
        z-index: 1;
        flex: 0 0 auto;
        min-height: 0;
        background-size: cover;
        background-position: center;
        background-repeat: no-repeat;
      }
      .pane--flyer {
        isolation: isolate;
      }

      /* Flyer “cocido” al centro: usa el lado derecho del flyer */
      .auth-split > .pane.pane--flyer {
        background-size: cover !important;
        background-position: right center !important;
        background-repeat: no-repeat !important;
      }

      /* Flyer COMPLETO (contain) opcional */
      .auth-split.original-flyer .pane--flyer {
        background-size: contain !important;
        background-position: center left !important;
        background-color: #000;
      }

      .pane-grad-left {
        position: absolute;
        inset: 0;
        z-index: 1;
        background: linear-gradient(
          90deg,
          rgba(0, 0, 0, 0.35) 0%,
          rgba(0, 0, 0, 0) 60%
        );
        pointer-events: none;
      }

      .pane--form {
        isolation: isolate;
        background: transparent; /* el fondo ya lo pone ::after */
        display: grid;
        align-items: center;
      }
      .pane-grad-right {
        position: absolute;
        inset: 0;
        z-index: 1;
        background: linear-gradient(
          180deg,
          rgba(0, 0, 0, 0.35) 0%,
          rgba(0, 0, 0, 0.65) 100%
        );
        pointer-events: none;
      }
      .pane-grad-right-edge {
        position: absolute;
        inset: 0;
        z-index: 1;
        background: linear-gradient(
          270deg,
          rgba(0, 0, 0, 0.35) 0%,
          rgba(0, 0, 0, 0) 60%
        );
        pointer-events: none;
      }

      /* Contenido del form */
      .form-wrap {
        position: relative;
        z-index: 2;
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px clamp(16px, 2.5vw, 40px);
      }
      .login-host {
        width: 100%;
        max-width: clamp(320px, 26vw, 420px);
        margin-inline: auto;
      }
      .auth-card {
        backdrop-filter: blur(6px);
        background: rgba(255, 255, 255, 0.9);
        border: 1px solid rgba(255, 255, 255, 0.6);
        border-radius: 16px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
        padding: 22px 20px;
      }

      /* ===== Ratios desktop (60/40) ===== */
      @media (min-width: 1200px) {
        .auth-split > .pane.pane--flyer {
          flex-basis: 60%;
          max-width: 60%;
        }
        .auth-split > .pane.pane--form {
          flex-basis: 40%;
          max-width: 40%;
        }
      }
      /* Mantén 60/40 también en 1200–1440 */
      @media (max-width: 1440px) and (min-width: 1200px) {
        .auth-split > .pane.pane--flyer {
          flex-basis: 60%;
          max-width: 60%;
        }
        .auth-split > .pane.pane--form {
          flex-basis: 40%;
          max-width: 40%;
        }
        .login-host {
          max-width: clamp(320px, 24vw, 380px);
        }
      }

      /* (Opcional) invertir lados en REGISTER */
      @media (min-width: 1200px) {
        .auth-split.is-register .pane--form {
          order: 1;
        }
        .auth-split.is-register .pane--flyer {
          order: 2;
        }
      }

      /* ===== Mobile ===== */
      @media (max-width: 1199.98px) {
        .pane--flyer {
          display: none;
        }
        .pane--form {
          flex-basis: 100%;
          max-width: 100%;
          display: flex;
          overflow-y: auto;
        }
        .form-wrap {
          padding: 24px;
          max-height: 100vh;
          overflow-y: auto;
          align-items: flex-start;
        }
        .login-host {
          width: min(420px, 100%);
        }
        /* cuando no hay flyer, centra el fondo */
        .auth-split::after {
          background-position: center;
        }
      }

      /* Evitar que el template del login sume altura extra */
      .auth-split .login-hero {
        min-height: auto !important;
        padding: 0 !important;
      }
    `,
  ],
})
export class AuthLayoutComponent implements OnInit, OnDestroy {
  currentYear = currentYear;

  private renderer = inject(Renderer2);
  private router = inject(Router);
  private destroy$ = new Subject<void>();

  isLogin = false;
  isRegister = false;
  isAdmin = false;

  /** “Contain/cover” toggles (puedes ajustarlos por ruta) */
  showOriginalFlyer = false; // flyer completo (contain)
  showOriginalForm = false; // fondo form completo (contain)

  /** Imágenes */
  imageSrc = "assets/img-webp/login-flyer.webp"; // flyer
  imageAlt = "Login";
  bgUrl = "assets/img-webp/login-fondo.webp"; // fondo del form

  ngOnInit(): void {
    this.renderer.addClass(document.body, "h-100");
    this.updateByRoute(this.router.url);
    this.router.events
      .pipe(
        filter((ev) => ev instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe((ev: any) =>
        this.updateByRoute(ev.urlAfterRedirects || ev.url)
      );
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.renderer.removeClass(document.body, "h-100");
  }

  private updateByRoute(url: string): void {
    const u = (url || "").toLowerCase();

    const isLogin = u.includes("/login");
    const isRegister = u.includes("/signup") || u.includes("/register");
    const isAdmin = u.includes("/admin");

    // admin se muestra como login (sin card)
    this.isLogin = isLogin || isAdmin;
    this.isRegister = isRegister;
    this.isAdmin = isAdmin;

    if (isRegister) {
      this.imageSrc = "assets/img-webp/register-flyer.webp";
      this.bgUrl = "assets/img-webp/login-fondo.webp"; // cambia si tienes uno específico
      this.showOriginalFlyer = false; // flyer rellena (cover)
      this.showOriginalForm = false; // fondo rellena (cover)
    } else if (isAdmin) {
      this.imageSrc = "assets/img-webp/FLYER_BN_ADMIN.webp"; // tu flyer admin
      this.bgUrl = "assets/img-webp/login-fondo.webp";
      this.showOriginalFlyer = true; // ej. mostrar flyer completo
      this.showOriginalForm = false; // fondo como cover
    } else {
      // LOGIN default
      this.imageSrc = "assets/img-webp/login-flyer.webp";
      this.bgUrl = "assets/img-webp/login-fondo.webp";
      this.showOriginalFlyer = true; // si quieres ver el flyer completo
      this.showOriginalForm = false; // fondo como cover
    }
  }
}
