import { Component, OnInit } from '@angular/core';
import {
  FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators,
} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import { ClientService } from '@core/services/client.service';
import { NgClass, NgIf } from '@angular/common';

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

  constructor(
    private fb: FormBuilder,
    private clientService: ClientService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.signInForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });
  }

  get formValues() { return this.signInForm.controls; }

  login(): void {
    this.submitted = true;
    if (this.signInForm.invalid) return;

    this.clientService.login(this.signInForm.value).subscribe({
      next: (res) => {
        // ✅ Guarda el JWT con la clave que usan los guards/servicio
        localStorage.setItem('token', res.token);

        // ✅ Extrae role del payload si viene, si no, fallback "client"
        try {
          const payload = JSON.parse(atob(res.token.split('.')[1] || 'e30='));
          const role = (payload?.role ?? '').toString().toLowerCase() || 'client';
          localStorage.setItem('role', role);
        } catch {
          localStorage.setItem('role', 'client');
        }

        // (opcional) datos del cliente para el header
        if (res.client) localStorage.setItem('clientData', JSON.stringify(res.client));

        // ✅ Respeta el returnUrl si venía del guard (/login?returnUrl=/profile)
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        this.router.navigateByUrl(returnUrl || '/home');
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Error al iniciar sesión';
      },
    });
  }
}
