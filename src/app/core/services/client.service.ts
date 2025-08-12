// src/app/core/services/client.service.ts
import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable, map } from "rxjs";
import { environment } from "../../../environments/environments";

// Si te sirve fuera, puedes exportarlo
export interface ClientDto {
  id: number;
  firstName: string;
  lastName: string;
  dni: string;
  email: string;
  phone?: string;
  imageUrl?: string;
  isVerified: boolean;
  gender?: "M" | "F" | "Otro" | null;
  address?: string | null;
  birthday?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

@Injectable({ providedIn: "root" })
export class ClientService {
  private apiUrl = `${environment.apiUrl}/clients`;

  constructor(private http: HttpClient) {}

  /** Headers con token + Accept JSON */
  private authHeaders(): HttpHeaders {
    const raw =
      localStorage.getItem("clientToken") ||
      localStorage.getItem("token") ||
      "";
    const token = raw.startsWith("Bearer ") ? raw.slice(7) : raw;
    let headers = new HttpHeaders({ Accept: "application/json" });
    if (token) headers = headers.set("Authorization", `Bearer ${token}`);
    return headers;
  }

  // ---------- Auth / verificación ----------
  register(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, data, {
      headers: this.authHeaders(),
    });
  }

  login(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, data, {
      headers: this.authHeaders(),
    });
  }

  verifyEmail(token: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/verify-email?token=${token}`, {
      headers: this.authHeaders(),
    });
  }

  resendVerification(data: { email: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/resend-verification`, data, {
      headers: this.authHeaders(),
    });
  }

  // ---------- Perfil ----------
  /** Algunas APIs devuelven { client: {...} }. Esto lo normaliza. */
  getProfileByEmail(): Observable<ClientDto> {
    return this.http
      .get(`${this.apiUrl}/profile/email`, { headers: this.authHeaders() })
      .pipe(map((res: any) => (res?.client ?? res) as ClientDto));
  }

  getProfileById(id: number): Observable<ClientDto> {
    return this.http
      .get(`${this.apiUrl}/profile/${id}`, { headers: this.authHeaders() })
      .pipe(map((res: any) => (res?.client ?? res) as ClientDto));
  }

  updateProfile(id: number, data: Partial<ClientDto>): Observable<any> {
    return this.http.put(`${this.apiUrl}/profile/${id}`, data, {
      headers: this.authHeaders(),
    });
  }

  // ---------- Seguridad ----------
  changePassword(
    id: number,
    data: { currentPassword: string; newPassword: string }
  ): Observable<any> {
    // Por si tu backend espera oldPassword
    const body = { ...data, oldPassword: data.currentPassword };
    return this.http.put(`${this.apiUrl}/change-password/${id}`, body, {
      headers: this.authHeaders(),
    });
  }

  // ---------- Participaciones ----------
  getParticipationByDni(dni: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/participation/${dni}`, {
      headers: this.authHeaders(),
    });
  }

  // ---------- Admin ----------
  getAllClients(): Observable<ClientDto[]> {
    return this.http
      .get(`${this.apiUrl}`, { headers: this.authHeaders() })
      .pipe(
        map(
          (res: any) =>
            (Array.isArray(res) ? res : res?.rows ?? []) as ClientDto[]
        )
      );
  }

  /** DELETE /clients/:id  -> controlador que enviaste */
  deleteClient(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      headers: this.authHeaders(),
    });
  }

  deactivateAccount(
    id: number,
    body: { currentPassword: string; reason?: string }
  ) {
    return this.http.patch(`${this.apiUrl}/profile/${id}/deactivate`, body, {
      headers: this.authHeaders(),
    });
  }

  reactivateAccount(id: number) {
    return this.http.patch(
      `${this.apiUrl}/profile/${id}/reactivate`,
      {},
      {
        headers: this.authHeaders(),
      }
    );
  }
}
