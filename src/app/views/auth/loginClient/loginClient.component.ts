import { Component, OnInit } from '@angular/core';
import {FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators} from '@angular/forms';
import { Router } from '@angular/router';
import { ClientService } from '@core/services/client.service'
import {NgClass, NgIf} from '@angular/common';

@Component({
  selector: 'app-login-client',
  templateUrl: './loginClient.component.html',
  imports: [
    NgClass,
    FormsModule,
    ReactiveFormsModule,
    NgIf
  ],
  styleUrls: ['./loginClient.component.scss']
})
export class LoginClientComponent implements OnInit {
  signInForm!: FormGroup;
  submitted = false;
  errorMessage: string = '';

  constructor(
    private fb: FormBuilder,
    private clientService: ClientService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.signInForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  get formValues() {
    return this.signInForm.controls;
  }

  login(): void {
    this.submitted = true;

    if (this.signInForm.invalid) {
      return;
    }

    this.clientService.login(this.signInForm.value).subscribe({
      next: (res) => {
        // Guardar token y datos del cliente
        localStorage.setItem('clientToken', res.token);
        localStorage.setItem('clientData', JSON.stringify(res.client));

        // Redirigir donde quieras
        this.router.navigate(['/home']);
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Error al iniciar sesión';
      }
    });
  }
}
