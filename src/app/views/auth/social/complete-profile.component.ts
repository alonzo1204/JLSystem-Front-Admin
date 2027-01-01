import { AfterViewInit, Component, OnInit, computed, inject, input, signal, viewChild } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { finalize } from "rxjs";
import { ClientService } from "@core/services/client.service";
import { ClientSessionService } from "@core/services/client-session.service";
import {
  PROVIDER_NAMES,
  PendingSocialAccount,
  SocialAuthService,
} from "@core/services/social-auth.service";
import { DniInputComponent } from "@/app/shared/dni-input/dni-input.component";

/** Último paso del registro con Google o Facebook: sin documento no se crea la cuenta */
@Component({
  selector: "app-complete-profile",
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, DniInputComponent],
  templateUrl: "./complete-profile.component.html",
  styleUrl: "./complete-profile.component.scss",
})
export class CompleteProfileComponent implements OnInit, AfterViewInit {
  readonly account = input.required<PendingSocialAccount>();

  private readonly fb = inject(FormBuilder);
  private readonly clients = inject(ClientService);
  private readonly session = inject(ClientSessionService);
  private readonly social = inject(SocialAuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly dniInput = viewChild(DniInputComponent);

  readonly providerName = computed(() => PROVIDER_NAMES[this.account().provider]);
  readonly saving = signal(false);
  readonly submitted = signal(false);
  readonly error = signal("");
  /** El documento o el correo ya tienen cuenta */
  readonly exists = signal(false);

  readonly form = this.fb.nonNullable.group({
    email: ["", [Validators.required, Validators.email]],
    dni: ["", Validators.required], // el formato lo valida app-dni-input
    firstName: ["", [Validators.required, Validators.pattern(/\S/), Validators.maxLength(60)]],
    lastName: ["", [Validators.required, Validators.pattern(/\S/), Validators.maxLength(60)]],
    phone: ["", [Validators.required, Validators.pattern(/^\d{9}$/)]],
  });

  ngOnInit(): void {
    const { email, firstName, lastName } = this.account().profile;
    this.form.patchValue({ email: email ?? "", firstName, lastName });
  }

  ngAfterViewInit(): void {
    this.dniInput()?.focus();
  }

  invalid(field: keyof typeof this.form.controls): boolean {
    return this.submitted() && this.form.controls[field].invalid;
  }

  digits(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.form.controls.phone.setValue(input.value.replace(/\D/g, "").slice(0, 9));
  }

  save(): void {
    this.submitted.set(true);
    this.error.set("");
    this.exists.set(false);
    if (this.saving()) return;
    if (this.form.controls.dni.invalid) this.dniInput()?.focus();
    if (this.form.invalid) return;

    const { provider, idToken, profile } = this.account();
    this.saving.set(true);
    this.clients
      .socialRegister(provider, {
        idToken,
        ...this.form.getRawValue(),
        imageUrl: profile.imageUrl,
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: async (session) => {
          if (!session.token) {
            this.social.unconfirmedEmail.set(session.email ?? this.form.controls.email.value);
            this.social.pending.set(null);
            return;
          }
          await this.session.start(
            session,
            "register",
            this.route.snapshot.queryParamMap.get("returnUrl")
          );
          this.social.pending.set(null);
        },
        error: (err) => {
          if (err?.status === 409) {
            this.exists.set(true);
          } else if (err?.status === 401) {
            this.error.set(
              `Pasó mucho tiempo y ${this.providerName()} pide confirmar de nuevo. Usa «Elegir otra cuenta» y vuelve a entrar.`
            );
          } else {
            this.error.set(err?.error?.message || "No pudimos crear tu cuenta. Inténtalo de nuevo.");
          }
        },
      });
  }

  cancel(): void {
    this.social.pending.set(null);
  }
}
