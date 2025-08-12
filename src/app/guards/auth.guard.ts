import { Injectable } from '@angular/core';
import {
  CanActivate, CanActivateChild, CanLoad,
  ActivatedRouteSnapshot, RouterStateSnapshot, Route, UrlSegment, Router, UrlTree
} from '@angular/router';
import { SecurityAuthService } from '@core/services/auth.service';

type GuardResult = boolean | UrlTree;

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate, CanActivateChild, CanLoad {
  constructor(private auth: SecurityAuthService, private router: Router) {}

  private redirectByRole(role: string | null): UrlTree {
    return role === 'admin' ? this.router.createUrlTree(['/admin']) : this.router.createUrlTree(['/home']);
  }

  private check(required?: string[] | string, returnUrl?: string): GuardResult {
    // 1) sin token o expirado → login
    if (!this.auth.isAuthenticated()) {
      return this.auth.buildLoginUrlTree(this.router, returnUrl);
    }

    // 2) roles (opcional)
    const requiredRoles = Array.isArray(required) ? required : required ? [required] : [];
    if (requiredRoles.length) {
      const role = this.auth.getRole();
      if (!role || !requiredRoles.includes(role)) {
        return this.redirectByRole(role);
      }
    }

    // 3) ok
    return true;
  }

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): GuardResult {
    const roles = (route.data?.['roles'] as string[] | undefined) ?? route.data?.['expectedRole'];
    return this.check(roles, state.url);
  }

  canActivateChild(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): GuardResult {
    const roles = (route.data?.['roles'] as string[] | undefined) ?? route.data?.['expectedRole'];
    return this.check(roles, state.url);
  }

  canLoad(route: Route, segments: UrlSegment[]): GuardResult {
    const path = '/' + segments.map(s => s.path).join('/');
    const roles = (route.data?.['roles'] as string[] | undefined) ?? route.data?.['expectedRole'];
    return this.check(roles, path);
  }
}
