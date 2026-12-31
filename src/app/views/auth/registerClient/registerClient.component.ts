import { Component, OnInit, OnDestroy } from "@angular/core";
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
  ValidationErrors,
} from "@angular/forms";
import { ClientService } from "@core/services/client.service";
import { SocialAuthService } from "@core/services/social-auth.service";
import { DniInputComponent } from "@/app/shared/dni-input/dni-input.component";
import { WelcomeService } from "@/app/shared/welcome/welcome.service";
import { SocialButtonsComponent } from "../social/social-buttons.component";
import { CompleteProfileComponent } from "../social/complete-profile.component";
import { Router, RouterLink } from "@angular/router";
import { NgClass, NgIf } from "@angular/common";
import { Subject } from "rxjs";
import { takeUntil, finalize } from "rxjs/operators";
import { ConfirmEmailComponent } from "../social/confirm-email.component";

@Component({
  selector: "app-register-client",
  standalone: true,
  templateUrl: "./registerClient.component.html",
  imports: [ReactiveFormsModule, NgClass, NgIf, RouterLink, DniInputComponent, SocialButtonsComponent, CompleteProfileComponent, ConfirmEmailComponent],
  styleUrls: ["./registerClient.component.scss"],
})
export class RegisterClientComponent implements OnInit, OnDestroy {
  registerForm!: FormGroup;
  submitted = false;
  errorMessage = "";
  successMessage = "";

  // Modal de éxito
  showSuccessModal = false;

  // Estado de envío (para el botón)
  isSubmitting = false;

  // Ojos
  passwordVisible = false;
  confirmVisible = false;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private clientService: ClientService,
    private router: Router,
    private welcome: WelcomeService,
    readonly social: SocialAuthService
  ) {}

  ngOnInit(): void {
    this.registerForm = this.fb.group(
      {
        firstName: ["", [Validators.required, Validators.maxLength(60)]],
        lastName: ["", [Validators.required, Validators.maxLength(60)]],
        email: ["", [Validators.required, Validators.email]],
        phone: [""], // validadores se aplican abajo
        dni: [""], // validadores se aplican abajo
        password: [
          "",
          [
            Validators.required,
            Validators.minLength(6),
            this.atLeastOneNumber(),
          ],
        ],
        confirmPassword: ["", [Validators.required]],
      },
      { validators: this.passwordsMatch("password", "confirmPassword") }
    );

    // Validadores exactos para phone/dni
    const phoneCtrl = this.registerForm.get("phone")!;
    phoneCtrl.clearValidators();
    phoneCtrl.addValidators([Validators.required, this.exactDigits(9)]);
    phoneCtrl.updateValueAndValidity({ emitEvent: false });

    const dniCtrl = this.registerForm.get("dni")!;
    dniCtrl.clearValidators();
    dniCtrl.addValidators([Validators.required, this.exactDigits(8)]);
    dniCtrl.updateValueAndValidity({ emitEvent: false });

    // Sanitizar siempre
    this.bindDigitsSanitizer("phone", 9);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    document.body.classList.remove("modal-open");
    document.body.style.overflow = "";
  }

  // ===== VALIDADORES CUSTOM =====
  private atLeastOneNumber(): ValidatorFn {
    return (c: AbstractControl) =>
      /\d/.test(String(c.value ?? "")) ? null : { numberRequired: true };
  }

  private passwordsMatch(pwCtrl: string, cpwCtrl: string): ValidatorFn {
    return (group: AbstractControl) => {
      const p = group.get(pwCtrl)?.value ?? "";
      const c = group.get(cpwCtrl)?.value ?? "";
      return p === c ? null : { passwordMismatch: true };
    };
  }

  private exactDigits(len: number): ValidatorFn {
    return (c: AbstractControl) => {
      const digits = String(c.value ?? "").replace(/\D/g, "");
      return digits.length === len
        ? null
        : { digits: { required: len, actual: digits.length } };
    };
  }

  private bindDigitsSanitizer(controlName: "phone", maxLen: number) {
    const ctrl = this.registerForm.get(controlName);
    ctrl?.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((val) => {
      const clean = String(val ?? "")
        .replace(/\D/g, "")
        .slice(0, maxLen);
      if (clean !== val) {
        ctrl.setValue(clean, { emitEvent: false });
        ctrl.updateValueAndValidity({ onlySelf: true, emitEvent: false });
      }
    });
  }

  onDigitsOnly(controlName: "phone", maxLen: number) {
    const ctrl = this.registerForm.get(controlName);
    if (!ctrl) return;
    const clean = String(ctrl.value ?? "")
      .replace(/\D/g, "")
      .slice(0, maxLen);
    if (clean !== ctrl.value) ctrl.setValue(clean, { emitEvent: false });
    ctrl.updateValueAndValidity({ onlySelf: true, emitEvent: false });
  }

  // ===== GETTERS PARA HTML =====
  get f() {
    return this.registerForm.controls as {
      firstName: FormControl;
      lastName: FormControl;
      email: FormControl;
      phone: FormControl;
      dni: FormControl;
      password: FormControl;
      confirmPassword: FormControl;
    };
  }
  get phone() {
    return this.registerForm.get("phone")!;
  }
  get dni() {
    return this.registerForm.get("dni")!;
  }
  get password() {
    return this.registerForm.get("password")!;
  }
  get confirmPassword() {
    return this.registerForm.get("confirmPassword")!;
  }

  get dniMessage(): string {
    if (this.submitted && this.dni.errors?.["taken"]) return "Este DNI ya tiene una cuenta.";
    if (this.submitted && this.dni.invalid) {
      return "Escribe los 8 dígitos de tu DNI. Sin él no podemos crear tu cuenta.";
    }
    return "Con tu DNI identificamos tus tickets y entregamos los premios. Después no se puede cambiar.";
  }

  // ===== SUBMIT =====
  register(): void {
    this.submitted = true;

    this.onDigitsOnly("phone", 9);
    this.registerForm.updateValueAndValidity({ emitEvent: false });

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const payload: any = { ...this.registerForm.value };
    delete payload.confirmPassword;

    this.isSubmitting = true;

    this.clientService
      .register(payload)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.isSubmitting = false;
        }) // ← siempre se limpia
      )
      .subscribe({
        next: () => {
          // Limpieza del formulario
          this.successMessage = "";
          this.errorMessage = "";
          this.registerForm.reset();
          this.submitted = false;

          this.welcome.play("register", payload.firstName, () => {
            this.showSuccessModal = true;
            document.body.classList.add("modal-open");
          });
        },
        error: (err) => {
          const code = err?.error?.code ?? err?.status;
          const field = String(err?.error?.field ?? "").toLowerCase();
          const msg = String(err?.error?.message ?? "").toLowerCase();
          const isDup =
            code === 409 || /(exists|duplicate|already|used|taken)/i.test(msg);

          if (isDup) {
            if (field === "email" || /email/i.test(msg)) {
              const emailCtrl = this.registerForm.get("email")!;
              emailCtrl.setErrors({ ...(emailCtrl.errors ?? {}), taken: true });
              emailCtrl.markAsTouched();
            }
            if (field === "dni" || /dni/i.test(msg)) {
              const dniCtrl = this.registerForm.get("dni")!;
              dniCtrl.setErrors({ ...(dniCtrl.errors ?? {}), taken: true });
              dniCtrl.markAsTouched();
            }
            this.errorMessage = "Ya existe un cliente con ese email o DNI.";
            this.successMessage = "";
            return;
          }

          this.errorMessage = err?.error?.message || "Error al registrar";
          this.successMessage = "";
        },
      });
  }

  // Botón del modal
  confirmSuccess() {
    this.router.navigate(["/login"], { queryParamsHandling: "preserve" });
  }
}
