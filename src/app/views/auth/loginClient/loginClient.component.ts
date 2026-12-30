import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ClientService } from '@core/services/client.service';
import { NgClass, NgIf } from '@angular/common';

// Declaración global para usar bootstrap.Modal
declare var bootstrap: any;

@Component({
  selector: 'app-login-client',
  standalone: true,
  imports: [NgClass, FormsModule, ReactiveFormsModule, NgIf, RouterLink],
  templateUrl: './loginClient.component.html',
  styleUrls: ['./loginClient.component.scss'],
})
export class LoginClientComponent implements OnInit {

  signInForm!: FormGroup;
  submitted = false;
  errorMessage = '';
  passwordVisible = false;
  loading = false;

  // Forgot password
  forgotForm!: FormGroup;
  forgotLoading = false;
  forgotError = '';
  forgotSuccess = '';
  modalInstance: any;

  constructor(
    private fb: FormBuilder,
    private clientService: ClientService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    // Login
    this.signInForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });

    // Forgot password
    this.forgotForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      dni: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  get formValues() {
    return this.signInForm.controls;
  }

  // ============================================================
  //                      LOGIN
  // ============================================================
  login(): void {
    this.submitted = true;
    if (this.signInForm.invalid) return;

    this.loading = true;
    this.errorMessage = '';
    this.clientService.login(this.signInForm.value).subscribe({
      next: (res) => {
        localStorage.setItem('token', res.token);

        // Extraer rol
        try {
          const payload = JSON.parse(atob(res.token.split('.')[1] || 'e30='));
          const role = (payload?.role ?? '').toString().toLowerCase() || 'client';
          localStorage.setItem('role', role);
        } catch {
          localStorage.setItem('role', 'client');
        }

        if (res.client) {
          localStorage.setItem('clientData', JSON.stringify(res.client));
        }

        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        this.router.navigateByUrl(returnUrl || '/home');
      },

      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.message || 'No pudimos iniciar sesión. Inténtalo de nuevo.';
      },
    });
  }

  // ============================================================
  //              OLVIDÉ MI CONTRASEÑA (MODAL)
  // ============================================================
  openForgotModal(event?: Event) {
    if (event) event.preventDefault();

    const modalEl = document.getElementById('forgotPasswordModal');
    if (!modalEl) {
      console.error('❌ Modal HTML no encontrado');
      return;
    }

    this.modalInstance = new bootstrap.Modal(modalEl, {
      backdrop: true,
      keyboard: true,
    });

    this.modalInstance.show();
  }

  closeForgotModal() {
    try {
      this.modalInstance?.hide();
    } catch {}

    this.forgotForm.reset();
    this.forgotError = '';
    this.forgotSuccess = '';
    this.forgotLoading = false;
  }

  submitForgotPassword() {
    this.forgotError = '';
    this.forgotSuccess = '';
    this.forgotLoading = true;

    if (this.forgotForm.invalid) {
      this.forgotError = 'Completa todos los campos correctamente.';
      this.forgotLoading = false;
      return;
    }

    const data = this.forgotForm.value;

    this.clientService.requestPasswordReset(data).subscribe({
      next: (res: any) => {
        this.forgotSuccess =
          res?.message ||
          'Se envió una contraseña temporal a tu correo.';
        this.forgotLoading = false;

        // Cerrar suavemente
        setTimeout(() => this.closeForgotModal(), 1200);
      },

      error: (err: any) => {
        this.forgotError =
          err?.error?.message || 'No se pudo procesar la solicitud.';
        this.forgotLoading = false;
      },
    });
  }
}
