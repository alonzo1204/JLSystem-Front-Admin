import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router } from '@angular/router';
import { SecurityAuthService } from '@core/services/auth.service';

@Injectable({
  providedIn: 'root',
})
export class RoleGuard implements CanActivate {
  constructor(private authService: SecurityAuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const expectedRole = route.data['expectedRole']; // <-- lo leeremos desde la ruta
    const userRole = this.authService.getUserRole();

    if (userRole === expectedRole) {
      return true;
    }

    // Redireccionar si no tiene permisos
    this.router.navigate(['/unauthorized']);
    return false;
  }
}
