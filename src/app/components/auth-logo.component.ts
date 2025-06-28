//LOGO DEL PROGRAMA EN LA VENTANA DE LOGIN
import {CommonModule, NgOptimizedImage} from '@angular/common'
import { Component } from '@angular/core'
import { RouterLink } from '@angular/router'

@Component({
  selector: 'app-auth-logo',
  standalone: true,
  imports: [RouterLink, CommonModule, NgOptimizedImage],
  template: ` <a routerLink="/" class="auth-brand mb-4">
    <img
      ngSrc="assets/images/logoUMBRELLAlight.png"
      alt="dark logo"
      height="150"
      width="150"
      class="logo-dark"
      priority
    />
    <img
      ngSrc="assets/images/logoUMBRELLAdark.png"
      alt="logo light"
      height="150"
      width="150"
      class="logo-light"
      priority
    />
  </a>`,
})
export class AuthLogoComponent {}
