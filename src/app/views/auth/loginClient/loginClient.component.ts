import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ClientService } from '@core/services/client.service';
import { ClientSessionService } from '@core/services/client-session.service';
import { SocialAuthService } from '@core/services/social-auth.service';
import { NgClass, NgIf } from '@angular/common';
import { SocialButtonsComponent } from '../social/social-buttons.component';
import { CompleteProfileComponent } from '../social/complete-profile.component';
import { ConfirmEmailComponent } from '../social/confirm-email.component';

@Component({
  selector: 'app-login-client',
  standalone: true,
  imports: [NgClass, FormsModule, ReactiveFormsModule, NgIf, RouterLink, SocialButtonsComponent, CompleteProfileComponent, ConfirmEmailComponent],
  templateUrl: './loginClient.component.html',
})
export class LoginClientComponent implements OnInit {

  signInForm!: FormGroup;
  submitted = false;
  errorMessage = '';
  passwordVisible = false;
  loading = false;

  constructor(
    private fb: FormBuilder,
    private clientService: ClientService,
    private session: ClientSessionService,
    readonly social: SocialAuthService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.signInForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });
  }

  get formValues() {
    return this.signInForm.controls;
  }

  login(): void {
    this.submitted = true;
    if (this.signInForm.invalid) return;

    this.loading = true;
    this.errorMessage = '';
    this.clientService.login(this.signInForm.value).subscribe({
      next: (res) => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        this.session.start(res, 'login', returnUrl);
      },

      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.message || 'No pudimos iniciar sesión. Inténtalo de nuevo.';
      },
    });
  }
}
