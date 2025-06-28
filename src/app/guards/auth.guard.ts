import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { SecurityAuthService } from '@core/services/auth.service';

@Injectable({
  providedIn: 'root',
})
export class AuthGuard implements CanActivate {
  constructor(private securityAuthService: SecurityAuthService, private router: Router) {}

  canActivate(): boolean {
    if (this.securityAuthService.getToken()) {
      return true;
    }
    this.router.navigate(['/login']);
    return false;
  }
}
