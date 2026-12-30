import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Router } from "@angular/router";
import { BehaviorSubject, Observable } from "rxjs";
import { tap } from "rxjs/operators";
import { environment } from "@environment/environments";

type JwtPayload = {
  id?: number | string;
  role?: string;
  exp?: number;
  [k: string]: any;
};

@Injectable({ providedIn: "root" })
export class SecurityAuthService {
  private apiUrlAuth = `${environment.apiUrl}/auth`;
  private loggedIn = new BehaviorSubject<boolean>(
    this.hasToken() && !this.isTokenExpired()
  );

  constructor(private http: HttpClient, private router: Router) {}

  /** ---------- Auth API ---------- */
  login(email: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrlAuth}/login`, { email, password }).pipe(
      tap((res: any) => {
        // espera res.token (JWT). Otros campos opcionales:
        localStorage.setItem("token", res.token);
        if (res.email) localStorage.setItem("email", res.email);
        if (res.name) localStorage.setItem("username", res.name);
        if (res.role) localStorage.setItem("role", res.role);
        if (res.role) localStorage.setItem("adminToken", res.token);
        this.loggedIn.next(true);
      })
    );
  }

  logout(redirect = true): void {
    this.clearSession();
    this.loggedIn.next(false);
    if (redirect) this.router.navigate(["/login"]);
  }

  /** Borra todo rastro de la sesión, también el token de administrador. */
  clearSession(): void {
    for (const key of [
      "token",
      "adminToken",
      "clientToken",
      "role",
      "email",
      "username",
      "clientData",
    ]) {
      localStorage.removeItem(key);
    }
  }

  /** ---------- Token utils ---------- */
  getToken(): string | null {
    return localStorage.getItem("token");
  }

  auth$(): Observable<boolean> {
    return this.loggedIn.asObservable();
  }

  private hasToken(): boolean {
    return !!localStorage.getItem("token");
  }

  private decode(): JwtPayload | null {
    const token = this.getToken();
    if (!token) return null;
    try {
      const [, payload] = token.split(".");
      // El JWT usa base64url, que atob no entiende
      const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(base64)) as JwtPayload;
    } catch {
      return null;
    }
  }

  isTokenExpired(): boolean {
    const payload = this.decode();
    if (!payload) return true; // token ilegible
    const exp = payload.exp; // segundos epoch
    if (!exp) return false;
    const now = Math.floor(Date.now() / 1000);
    return exp < now;
  }

  /** ---------- User info ---------- */
  getRole(): string | null {
    return this.decode()?.role ?? null;
  }

  getUserRole(): string | null {
    // compat: tu método previo
    return this.getRole();
  }

  getUserId(): string | null {
    const id = this.decode()?.id;
    return id != null ? String(id) : null;
  }

  /** ---------- Helpers de rol ---------- */
  isAuthenticated(): boolean {
    return !!this.getToken() && !this.isTokenExpired();
  }

  isClient(): boolean {
    return this.isAuthenticated() && this.getRole() === "client";
  }

  isAdmin(): boolean {
    return this.isAuthenticated() && this.getRole() === "admin";
  }

  /** ---------- Return URL ---------- */
  buildLoginUrlTree(router: Router, returnUrl?: string) {
    return router.createUrlTree(["/login"], {
      queryParams: returnUrl ? { returnUrl } : undefined,
    });
  }
}
