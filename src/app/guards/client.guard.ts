import { Injectable } from '@angular/core';
import {
  CanActivate,
  CanActivateChild,
  CanLoad,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Route,
  UrlSegment,
  UrlTree,
  Router,
} from '@angular/router';
import { SecurityAuthService } from '@core/services/auth.service';

type GuardResult = boolean | UrlTree;

@Injectable({ providedIn: 'root' })
export class ClientGuard implements CanActivate, CanActivateChild, CanLoad {
  constructor(private auth: SecurityAuthService, private router: Router) {}

  private toLogin(returnUrl?: string): UrlTree {
    return this.router.createUrlTree(['/login'], {
      queryParams: returnUrl ? { returnUrl } : undefined,
    });
  }

  private redirectByRole(role: string | null): UrlTree {
    // Si hay token pero no es cliente, llévalo a su área
    if (role === 'admin') return this.router.createUrlTree(['/admin']);
    return this.router.createUrlTree(['/home']);
  }

  private check(returnUrl?: string): GuardResult {
    // 1) No autenticado o token expirado → login
    if (!this.auth.isAuthenticated()) {
      return this.toLogin(returnUrl);
    }

    // 2) Debe ser CLIENTE
    if (this.auth.getRole() !== 'client') {
      return this.redirectByRole(this.auth.getRole());
    }

    // 3) OK
    return true;
  }

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): GuardResult {
    return this.check(state.url);
  }

  canActivateChild(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): GuardResult {
    return this.check(state.url);
  }

  canLoad(route: Route, segments: UrlSegment[]): GuardResult {
    const url = '/' + segments.map(s => s.path).join('/');
    return this.check(url);
  }
}
