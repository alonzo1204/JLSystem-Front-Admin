import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router, UrlTree } from '@angular/router';
import { SecurityAuthService } from '@core/services/auth.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private auth: SecurityAuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean | UrlTree {
    const expected = (route.data?.['roles'] as string[] | undefined) ?? route.data?.['expectedRole'];
    const requiredRoles = Array.isArray(expected) ? expected : expected ? [expected] : [];
    const role = this.auth.getRole();

    if (requiredRoles.length === 0) return true;          // no se pidió rol
    if (role && requiredRoles.includes(role)) return true;

    // si no tiene el rol, redirige “amigable”
    return role === 'admin'
      ? this.router.createUrlTree(['/admin'])
      : this.router.createUrlTree(['/home']);
  }
}
