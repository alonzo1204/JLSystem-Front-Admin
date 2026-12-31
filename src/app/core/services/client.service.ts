// src/app/core/services/client.service.ts
import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable, map } from "rxjs";
import { environment } from "../../../environments/environments";
import type { Client } from "@/app/models/client.model"; // ajusta el path si no usas alias
import type { ClientSession } from "./client-session.service";
import type { SocialProfile, SocialProvider } from "./social-auth.service";

type AuthMode = "client" | "admin" | "any" | "none";
export type DeactivateBody = { currentPassword?: string; reason?: string };

@Injectable({ providedIn: "root" })
export class ClientService {
  private apiUrl = `${environment.apiUrl}/clients`;

  constructor(private http: HttpClient) {}

  /** Construye headers según el modo:
   * - 'client' -> solo token de cliente (default para servicios cliente)
   * - 'admin'  -> solo token admin
   * - 'any'    -> toma client si hay; si no, usa admin (preferencia por menor privilegio)
   * - 'none'   -> sin Authorization (p.ej. login/register públicos)
   */
  private buildHeaders(mode: AuthMode = "client"): HttpHeaders {
    const normalize = (raw?: string | null) =>
      raw ? (raw.startsWith("Bearer ") ? raw : `Bearer ${raw}`) : null;

    const clientRaw =
      localStorage.getItem("clientToken") ||
      localStorage.getItem("token") ||
      null;
    const adminRaw = localStorage.getItem("adminToken") || null;

    const clientBearer = normalize(clientRaw);
    const adminBearer = normalize(adminRaw);

    let bearer: string | null = null;
    switch (mode) {
      case "client":
        bearer = clientBearer;
        break;
      case "admin":
        bearer = adminBearer;
        break;
      case "any":
        bearer = clientBearer ?? adminBearer;
        break; // prefer client
      case "none":
      default:
        bearer = null;
    }

    let headers = new HttpHeaders({ Accept: "application/json" });
    if (bearer) headers = headers.set("Authorization", bearer);
    return headers;
  }

  // ---------- Auth / verificación ----------
  register(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, data, {
      headers: this.buildHeaders("none"),
    });
  }

  login(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, data, {
      headers: this.buildHeaders("none"),
    });
  }

  /** Entra con Google o Facebook, o avisa que falta crear la cuenta */
  socialLogin(
    provider: SocialProvider,
    idToken: string
  ): Observable<ClientSession | { needsProfile: true; profile: SocialProfile }> {
    return this.http.post<ClientSession | { needsProfile: true; profile: SocialProfile }>(
      `${this.apiUrl}/${provider}`,
      { idToken },
      { headers: this.buildHeaders("none") }
    );
  }

  /** Sin `token` en la respuesta, la cuenta espera la confirmación del correo */
  socialRegister(
    provider: SocialProvider,
    data: {
      idToken: string;
      dni: string;
      email?: string;
      firstName: string;
      lastName: string;
      phone: string;
      imageUrl: string | null;
    }
  ): Observable<ClientSession> {
    return this.http.post<ClientSession>(`${this.apiUrl}/${provider}/register`, data, {
      headers: this.buildHeaders("none"),
    });
  }

  verifyEmail(token: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/verify-email?token=${token}`, {
      headers: this.buildHeaders("none"),
    });
  }

  resendVerification(data: { email: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/resend-verification`, data, {
      headers: this.buildHeaders("none"),
    });
  }

  // ---------- Perfil (servicios cliente) ----------
  // Usa 'any' si quieres que también funcione con token admin (admin o cliente)
  getProfileById(id: number): Observable<Client> {
    return this.http
      .get(`${this.apiUrl}/profile/${id}`, {
        headers: this.buildHeaders("any"),
      })
      .pipe(map((res: any) => (res?.client ?? res) as Client));
  }

  updateProfile(id: number, data: Partial<Client>): Observable<any> {
    return this.http.put(`${this.apiUrl}/profile/${id}`, data, {
      headers: this.buildHeaders("any"),
    });
  }

  // ---------- Seguridad (cliente dueñ@ o admin) ----------
  changePassword(
    id: number,
    data: { currentPassword: string; newPassword: string }
  ): Observable<any> {
    const body = { ...data, oldPassword: data.currentPassword };
    return this.http.put(`${this.apiUrl}/change-password/${id}`, body, {
      headers: this.buildHeaders("any"),
    });
  }

  // ---------- Participaciones (cliente o admin) ----------
  getParticipationByDni(dni: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/participation/${dni}`, {
      headers: this.buildHeaders("any"),
    });
  }

  // ---------- Admin ----------
  getAllClients(): Observable<Client[]> {
    return this.http
      .get(`${this.apiUrl}`, { headers: this.buildHeaders("admin") })
      .pipe(
        map(
          (res: any) => (Array.isArray(res) ? res : res?.rows ?? []) as Client[]
        )
      );
  }

  deleteClient(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      headers: this.buildHeaders("admin"),
    });
  }

  // ---------- Desactivar / Reactivar (cliente o admin) ----------
  deactivateAccount(
    id: number,
    body: DeactivateBody = {},
    mode: AuthMode = "any"
  ) {
    return this.http.patch(`${this.apiUrl}/profile/${id}/deactivate`, body, {
      headers: this.buildHeaders(mode),
    });
  }

  reactivateAccount(id: number, mode: AuthMode = "any") {
    return this.http.patch(
      `${this.apiUrl}/profile/${id}/reactivate`,
      {},
      { headers: this.buildHeaders(mode) }
    );
  }

  getClientNameByDni(dni: string): Observable<Client> {
    return this.http
      .get(`${this.apiUrl}/lookup/${dni}`, {
        headers: this.buildHeaders("admin"),
      })
      .pipe(map((res: any) => res as Client));
  }

  adminVerifyClient(clientId: number) {
    return this.http.post(
      `${this.apiUrl}/${clientId}/verify`,
      {},
      {
        headers: this.buildHeaders("admin"), // ⬅️ con Authorization
      }
    );
  }

  // (Opcional)
  adminUnverifyClient(clientId: number) {
    return this.http.post(
      `${this.apiUrl}/${clientId}/unverify`,
      {},
      {
        headers: this.buildHeaders("admin"),
      }
    );
  }

  getCurrentClient() {
    const data = localStorage.getItem('clientData');
    return data ? JSON.parse(data) : null;
  }

  // ---------- Recuperar contraseña (público) ----------
requestPasswordReset(body: { email: string; dni: string }) {
  return this.http.post(
    `${this.apiUrl}/forgot-password`,
    body,
    { headers: this.buildHeaders("none") } // ⬅️ no requiere autenticación
  );
}

}
