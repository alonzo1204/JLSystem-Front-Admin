import { Component, OnInit } from "@angular/core";
import {
  AbstractControl,
  FormBuilder, FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from "@angular/forms";
import { ClientService } from "@core/services/client.service";
import { Router, RouterLink } from "@angular/router";
import { NgClass, NgIf } from "@angular/common";

@Component({
  selector: "app-register-client",
  standalone: true,
  templateUrl: "./registerClient.component.html",
  imports: [ReactiveFormsModule, NgClass, NgIf, RouterLink],
  styleUrls: ["./registerClient.component.scss"],
})
export class RegisterClientComponent implements OnInit {
  registerForm!: FormGroup;
  submitted = false;
  errorMessage = "";
  successMessage = "";

  // para los ojitos
  passwordVisible = false;
  confirmVisible = false;

  constructor(
    private fb: FormBuilder,
    private clientService: ClientService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.registerForm = this.fb.group(
      {
        firstName: ["", [Validators.required, Validators.maxLength(60)]],
        lastName: ["", [Validators.required, Validators.maxLength(60)]],
        email: ["", [Validators.required, Validators.email]],

        // 👉 exactDigits limpia y valida por cantidad de dígitos (sin confiar en pattern)
        phone: ["", [Validators.required, this.exactDigits(9)]],
        dni: ["", [Validators.required, this.exactDigits(8)]],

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
  }

  // ===== VALIDADORES CUSTOM =====
  /** Debe contener al menos un número */
  private atLeastOneNumber(): ValidatorFn {
    return (c: AbstractControl) =>
      /\d/.test((c.value ?? "").toString()) ? null : { numberRequired: true };
  }

  /** password y confirmación deben coincidir */
  private passwordsMatch(pwCtrl: string, cpwCtrl: string): ValidatorFn {
    return (group: AbstractControl) => {
      const p = group.get(pwCtrl)?.value ?? "";
      const c = group.get(cpwCtrl)?.value ?? "";
      return p === c ? null : { passwordMismatch: true };
    };
  }

  /** Valida que, tras limpiar no-dígitos, la longitud sea exactamente `len` */
  private exactDigits(len: number): ValidatorFn {
    return (c: AbstractControl) => {
      const raw = (c.value ?? "").toString();
      const digits = raw.replace(/\D/g, "");
      return digits.length === len
        ? null
        : { digits: { required: len, actual: digits.length } };
    };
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

  /** Limpia a solo números y limita longitud */
  onDigitsOnly(controlName: "phone" | "dni", maxLen: number) {
    const ctrl = this.registerForm.get(controlName);
    if (!ctrl) return;
    const clean = (ctrl.value ?? "")
      .toString()
      .replace(/\D/g, "")
      .slice(0, maxLen);
    if (clean !== ctrl.value) {
      ctrl.setValue(clean, { emitEvent: false });
    }
    ctrl.updateValueAndValidity({ onlySelf: true, emitEvent: false });
  }

  // ===== SUBMIT =====
  register(): void {
    this.submitted = true;

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      // Debug útil si algo vuelve a fallar
      console.warn("[Register] invalid form", {
        value: this.registerForm.value,
        formErrors: this.registerForm.errors,
        phoneErrors: this.phone.errors,
        dniErrors: this.dni.errors,
        pwErrors: this.password.errors,
        cpwErrors: this.confirmPassword.errors,
      });
      return;
    }

    const payload: any = { ...this.registerForm.value };
    delete payload.confirmPassword;

    this.clientService.register(payload).subscribe({
      next: (res) => {
        this.successMessage =
          res?.message || "Registro exitoso. Revisa tu correo.";
        this.errorMessage = "";
        this.registerForm.reset();
        this.submitted = false;
        setTimeout(() => this.router.navigate(["/login"]), 1500);
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || "Error al registrar";
        this.successMessage = "";
      },
    });
  }
}
