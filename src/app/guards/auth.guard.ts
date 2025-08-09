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
    // Ajusta a tus rutas “home” por rol
    if (role === 'admin') return this.router.createUrlTree(['/admin']);
    return this.router.createUrlTree(['/home']);
  }

  private check(requiredRoles?: string[] | string, returnUrl?: string): GuardResult {
    // 1) Sin token o expirado → login
    if (!this.auth.isAuthenticated()) {
      return this.auth.buildLoginUrlTree(this.router, returnUrl);
    }

    // 2) Validar rol cuando la ruta lo pida
    if (requiredRoles && (Array.isArray(requiredRoles) ? requiredRoles.length : true)) {
      const roles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
      const role = this.auth.getRole();
      if (!role || !roles.includes(role)) {
        return this.redirectByRole(role);
      }
    }

    // 3) OK
    return true;
  }

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): GuardResult {
    const roles = (route.data?.['roles'] as string[] | undefined) ?? route.data?.['expectedRole'];
    return this.check(roles, state.url);
  }

  canActivateChild(child: ActivatedRouteSnapshot, state: RouterStateSnapshot): GuardResult {
    const roles = (child.data?.['roles'] as string[] | undefined) ?? child.data?.['expectedRole'];
    return this.check(roles, state.url);
  }

  canLoad(route: Route, segments: UrlSegment[]): GuardResult {
    const path = '/' + segments.map(s => s.path).join('/');
    const roles = (route.data?.['roles'] as string[] | undefined) ?? route.data?.['expectedRole'];
    return this.check(roles, path);
  }
}
