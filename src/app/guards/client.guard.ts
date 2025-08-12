import { Injectable } from '@angular/core';
import {
  CanActivate, CanActivateChild, CanLoad,
  ActivatedRouteSnapshot, RouterStateSnapshot, Route, UrlSegment, UrlTree, Router
} from '@angular/router';
import { SecurityAuthService } from '@core/services/auth.service';

type GuardResult = boolean | UrlTree;

@Injectable({ providedIn: 'root' })
export class ClientGuard implements CanActivate, CanActivateChild, CanLoad {
  constructor(private auth: SecurityAuthService, private router: Router) {}

  private toLogin(returnUrl?: string): UrlTree {
    return this.router.createUrlTree(['/login'], { queryParams: returnUrl ? { returnUrl } : undefined });
  }

  private redirectByRole(role: string | null): UrlTree {
    return role === 'admin' ? this.router.createUrlTree(['/admin']) : this.router.createUrlTree(['/home']);
  }

  private check(returnUrl?: string): GuardResult {
    if (!this.auth.isAuthenticated()) return this.toLogin(returnUrl);
    if (this.auth.getRole() !== 'client') return this.redirectByRole(this.auth.getRole());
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
