import { Component, inject } from '@angular/core'
import {
  FormsModule,
  ReactiveFormsModule,
  UntypedFormBuilder,
  Validators,
  type UntypedFormGroup,
} from '@angular/forms'
import { Store } from '@ngrx/store'
import { SecurityAuthService } from '@core/services/auth.service'
import { NgClass, NgIf } from '@angular/common'
import { Router } from '@angular/router';
// ...


@Component({
  selector: 'login',
  imports: [FormsModule, ReactiveFormsModule, NgClass, NgIf],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  signInForm!: UntypedFormGroup
  submitted: boolean = false
  public router = inject(Router);
  errorMessage: string = ''
  loading = false
  passwordVisible = false

  public fb = inject(UntypedFormBuilder)
  public store = inject(Store)
  public service = inject(SecurityAuthService)

  ngOnInit(): void {
    this.signInForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
    })
  }

  get formValues() {
    return this.signInForm.controls
  }

  login() {
    this.submitted = true;

    if (this.signInForm.invalid) {
      return;
    }

    const { email, password } = this.signInForm.value;

    this.loading = true;
    this.service.login(email, password).subscribe({
      next: (res) => {
        localStorage.setItem('token', res.token);
        this.errorMessage = '';
        this.router.navigate(['/events']);
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.message || err?.error?.error || 'No pudimos iniciar sesión. Inténtalo de nuevo.';
      }
    });
  }

}
