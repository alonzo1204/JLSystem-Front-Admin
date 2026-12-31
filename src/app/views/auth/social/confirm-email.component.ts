import { Component, OnInit, inject, input, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { finalize } from "rxjs";
import { ClientService } from "@core/services/client.service";
import { SocialAuthService } from "@core/services/social-auth.service";

/** La cuenta existe, pero no se puede entrar hasta confirmar el correo */
@Component({
  selector: "app-confirm-email",
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <img src="assets/img/logoJL.webp" alt="" class="auth-logo" width="104" height="104" />
    <h1 class="auth-title">Confirma tu correo</h1>
    <p class="auth-subtitle">
      Abre el enlace que te enviamos y ya podrás entrar. Si no lo ves, revisa la carpeta de spam.
    </p>

    @if (message(); as text) {
      <p class="alert py-2 px-3 mb-3" [class]="failed() ? 'alert-danger' : 'alert-success'" role="status">
        {{ text }}
      </p>
    }

    <form [formGroup]="form" (ngSubmit)="resend()" novalidate>
      <label class="form-label" for="confirm-email">Correo de tu cuenta</label>
      <div class="input-group input-group-neo">
        <input
          id="confirm-email"
          type="email"
          class="form-control"
          autocomplete="email"
          formControlName="email"
          [class.is-invalid]="submitted() && control.invalid"
        />
      </div>
      @if (submitted() && control.invalid) {
        <p class="invalid-feedback d-block">Escribe un correo válido.</p>
      }
      <button type="submit" class="btn btn-neo w-100 mt-3" [disabled]="sending()">
        {{ sending() ? "Enviando…" : "Enviar el enlace otra vez" }}
      </button>
    </form>
    <p class="auth-foot">
      <button type="button" class="btn link-neo" (click)="close()">Volver a iniciar sesión</button>
    </p>
  `,
})
export class ConfirmEmailComponent implements OnInit {
  readonly email = input("");

  private readonly clients = inject(ClientService);
  private readonly social = inject(SocialAuthService);

  readonly control = new FormControl("", {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });
  readonly form = new FormGroup({ email: this.control });
  readonly submitted = signal(false);
  readonly sending = signal(false);
  readonly failed = signal(false);
  readonly message = signal("");

  ngOnInit(): void {
    this.control.setValue(this.email());
  }

  resend(): void {
    this.submitted.set(true);
    if (this.control.invalid || this.sending()) return;

    this.sending.set(true);
    this.message.set("");
    this.clients
      .resendVerification({ email: this.control.value.trim() })
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: (res) => {
          this.failed.set(false);
          this.message.set(res?.message || "Te enviamos el enlace.");
        },
        error: (err) => {
          this.failed.set(true);
          this.message.set(err?.error?.message || "No pudimos enviarlo. Inténtalo en unos minutos.");
        },
      });
  }

  close(): void {
    this.social.unconfirmedEmail.set(null);
  }
}
