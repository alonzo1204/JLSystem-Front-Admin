//LOGO DEL SIDE BAR EN PEQUEÑO Y GRANDE
import {CommonModule, NgOptimizedImage} from '@angular/common'
import { Component } from '@angular/core'
import { RouterLink } from '@angular/router'

@Component({
  selector: 'app-logo-box',
  standalone: true,
  imports: [RouterLink, CommonModule, NgOptimizedImage],
  template: ` <a routerLink="/events" class="logo">
    <span class="logo-light">
      <span class="logo-lg"
      ><img ngSrc="assets/images/logoJL.png" alt="logo" height="150" width="150" priority
      /></span>
      <span class="logo-sm"
      ><img ngSrc="assets/images/logoUMBRELLAdark100x100.png" alt="small logo" height="100" width="100" priority
      /></span>
    </span>

    <span class="logo-dark">
      <span class="logo-lg"
      ><img ngSrc="assets/images/logoJL.png" alt="dark logo" height="150" width="150" priority
      /></span>
      <span class="logo-sm"
      ><img ngSrc="assets/images/logoUMBRELLAlight100x100.png" alt="small logo" height="100" width="100" priority
      /></span>
    </span>
  </a>`,
})
export class LogoBoxComponent {}
