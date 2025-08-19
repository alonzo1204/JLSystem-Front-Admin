import { Component, OnInit } from "@angular/core";
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from "@angular/forms";
import { ClientService } from "@core/services/client.service";
import {Router, RouterLink} from "@angular/router";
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

  constructor(
    private fb: FormBuilder,
    private clientService: ClientService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.registerForm = this.fb.group(
      {
        firstName: ["", Validators.required],
        lastName: ["", Validators.required],
        email: ["", [Validators.required, Validators.email]],
        phone: ["", Validators.required],
        dni: ["", Validators.required],
        password: ["", [Validators.required, Validators.minLength(6)]],
        confirmPassword: ["", Validators.required],
      },
      { validators: this.passwordMatchValidator() }
    );
  }

  get formValues() {
    return this.registerForm.controls;
  }

  passwordMatchValidator(): ValidatorFn {
    return (group: AbstractControl) => {
      const pw = group.get("password")?.value;
      const cpw = group.get("confirmPassword")?.value;
      return pw === cpw ? null : { passwordMismatch: true };
    };
  }

  register(): void {
    this.submitted = true;
    if (this.registerForm.invalid) {
      // Marca todos como touched para mostrar mensajes
      this.registerForm.markAllAsTouched();
      return;
    }

    // Preparamos el payload sin confirmPassword
    const payload: any = { ...this.registerForm.value };
    delete payload.confirmPassword;

    this.clientService.register(payload).subscribe({
      next: (res) => {
        this.successMessage =
          res.message || "Registro exitoso. Revisa tu correo.";
        this.errorMessage = "";
        this.registerForm.reset();
        this.submitted = false;
        setTimeout(() => {
          this.router.navigate(["/login"]);
        }, 1500);
      },
      error: (err) => {
        this.errorMessage = err.error?.message || "Error al registrar";
        this.successMessage = "";
      },
    });
  }
}
