import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ClientService } from '@core/services/client.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss']
})
export class ForgotPasswordComponent implements OnInit {

  form!: FormGroup;
  loading = false;
  error = '';
  success = '';

  constructor(
    private fb: FormBuilder,
    private clientService: ClientService
  ) {}

  ngOnInit(): void {
    // ⛔ Importantísimo: esto garantiza que el form EXISTE antes de que el template lo lea
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      dni: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  submit(): void {
    this.error = '';
    this.success = '';

    if (this.form.invalid) {
      this.error = 'Completa todos los campos correctamente.';
      return;
    }

    this.loading = true;

    this.clientService.requestPasswordReset(this.form.value).subscribe({
      next: (res: any) => {
        this.success = res.message || 'Se envió una contraseña temporal.';
        this.loading = false;
      },
      error: (err) => {
        this.error = err?.error?.message || 'Error al procesar la solicitud.';
        this.loading = false;
      }
    });
  }
}
