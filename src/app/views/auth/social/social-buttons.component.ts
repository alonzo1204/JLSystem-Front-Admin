import { Component, OnInit, inject, input, output, signal } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { HttpErrorResponse } from "@angular/common/http";
import { firstValueFrom } from "rxjs";
import { ClientService } from "@core/services/client.service";
import { ClientSessionService } from "@core/services/client-session.service";
import {
  SocialAuthService,
  SocialCancelledError,
  SocialProvider,
} from "@core/services/social-auth.service";

/** Acceso con Google y Facebook. Si la persona aún no tiene cuenta, deja `pending` listo para pedir el DNI */
@Component({
  selector: "app-social-buttons",
  standalone: true,
  template: `
    @if (social.providers.length) {
      <div class="social">
        @if (has("google")) {
          <button type="button" class="is-google" [disabled]="!!busy()" (click)="enter('google')">
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
            </svg>
            {{ busy() === "google" ? "Conectando…" : "Continuar con Google" }}
          </button>
        }
        @if (has("facebook")) {
          <button type="button" class="is-facebook" [disabled]="!!busy()" (click)="enter('facebook')">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#fff" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.09 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.09 24 18.1 24 12.07z" />
            </svg>
            {{ busy() === "facebook" ? "Conectando…" : "Continuar con Facebook" }}
          </button>
        }
      </div>
      <p class="or"><span>{{ separator() }}</span></p>
    }
  `,
  styleUrl: "./social-buttons.component.scss",
})
export class SocialButtonsComponent implements OnInit {
  readonly separator = input("o con tu correo");
  readonly failed = output<string>();

  readonly social = inject(SocialAuthService);
  private readonly clients = inject(ClientService);
  private readonly session = inject(ClientSessionService);
  private readonly route = inject(ActivatedRoute);

  readonly busy = signal<SocialProvider | null>(null);

  ngOnInit(): void {
    if (this.social.providers.length) this.social.preload();
  }

  has(provider: SocialProvider): boolean {
    return this.social.providers.includes(provider);
  }

  async enter(provider: SocialProvider): Promise<void> {
    if (this.busy()) return;
    this.busy.set(provider);
    this.failed.emit("");
    let idToken = "";

    try {
      idToken = await this.social.signIn(provider);
      const result = await firstValueFrom(this.clients.socialLogin(provider, idToken));
      if ("needsProfile" in result) {
        this.social.pending.set({ provider, idToken, profile: result.profile });
        return;
      }
      await this.session.start(
        result,
        "login",
        this.route.snapshot.queryParamMap.get("returnUrl")
      );
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.error?.code === "EMAIL_NOT_VERIFIED") {
        this.social.unconfirmedEmail.set(this.emailIn(idToken));
        return;
      }
      if (!(error instanceof SocialCancelledError)) this.failed.emit(this.messageOf(error));
    } finally {
      this.busy.set(null);
    }
  }

  /** Solo para rellenar el campo; quien valida el token es el servidor */
  private emailIn(idToken: string): string {
    try {
      const payload = idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(payload)).email ?? "";
    } catch {
      return "";
    }
  }

  private messageOf(error: unknown): string {
    const fallback = "No pudimos iniciar sesión. Inténtalo de nuevo.";
    if (error instanceof HttpErrorResponse) return error.error?.message || fallback;
    return error instanceof Error ? error.message : fallback;
  }
}
