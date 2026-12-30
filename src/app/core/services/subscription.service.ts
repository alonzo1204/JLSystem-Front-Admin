import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable } from "rxjs";
import { environment } from "@environment/environments";
import {
  Subscription,
  SubscriptionListResponse,
  SubscriptionUpdate,
} from "@/app/models/subscription.model";

@Injectable({
  providedIn: "root",
})
export class SubscriptionService {
  private apiUrl = `${environment.apiUrl}/subscriptions`;

  constructor(private http: HttpClient) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem("token"); // token de admin
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }

  create(data: {
    clientId: number;
    planId?: number;
    planCode?: string;
    startAt?: string;
    paymentImage?: string;
  }): Observable<any> {
    return this.http.post(`${this.apiUrl}`, data, {
      headers: this.getAuthHeaders(),
    });
  }

  listByClient(clientId: number): Observable<Subscription[]> {
    return this.http.get<Subscription[]>(`${this.apiUrl}/client/${clientId}`, {
      headers: this.getAuthHeaders(),
    });
  }

  getActiveByClient(clientId: number): Observable<Subscription> {
    return this.http.get<Subscription>(
      `${this.apiUrl}/client/${clientId}/active`,
      { headers: this.getAuthHeaders() }
    );
  }

  cancel(subscriptionId: number, payload?: { reason?: string }) {
    return this.http.post(
      `${this.apiUrl}/${subscriptionId}/cancel`,
      payload ?? {},
      { headers: this.getAuthHeaders() } // debe incluir Content-Type: application/json + Authorization
    );
  }

  renew(subscriptionId: number): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/${subscriptionId}/renew`,
      {},
      { headers: this.getAuthHeaders() }
    );
  }

  // --- NUEVOS (ADMIN) ---

  /** Lista todas las suscripciones con filtros opcionales: ?status=active|canceled|expired&q=texto&limit=50&offset=0 */
  listAll(params?: any): Observable<{ count: number; rows: Subscription[] }> {
    return this.http.get<{ count: number; rows: Subscription[] }>(
      `${this.apiUrl}`,
      { headers: this.getAuthHeaders(), params }
    );
  }

  /** Lista clientes con suscripciones (con filtros opcionales) */
  listClientsWithSubscriptions(params?: any): Observable<Subscription[]> {
    return this.http.get<Subscription[]>(`${this.apiUrl}/active-clients`, {
      headers: this.getAuthHeaders(),
      params,
    });
  }

  /** Lista clientes con suscripciones (con filtros opcionales) */
  listClientsWithPendingSubscriptions(
    params?: any
  ): Observable<Subscription[]> {
    return this.http.get<Subscription[]>(`${this.apiUrl}/pending-clients`, {
      headers: this.getAuthHeaders(),
      params,
    });
  }

  /** Lista solo las suscripciones canceladas */
  listCanceled(): Observable<Subscription[]> {
    return this.http.get<Subscription[]>(`${this.apiUrl}/canceled`, {
      headers: this.getAuthHeaders(),
    });
  }

  /** Actualiza suscripción */
  update(id: number, body: SubscriptionUpdate) {
    return this.http.put<{ message: string; subscription: Subscription }>(
      `${this.apiUrl}/${id}`,
      body,
      {
        headers: this.getAuthHeaders(), // si usas JWT
        // withCredentials: true,         // si usas cookies de sesión
      }
    );
  }

  /** Elimina suscripción (hard delete) */
  delete(subscriptionId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${subscriptionId}`, {
      headers: this.getAuthHeaders(),
    });
  }

  /** Validad pago suscripción (hard delete) */
  validatePayment(
    subscriptionId: number
  ): Observable<{ message: string; subscription: Subscription }> {
    return this.http.post<{ message: string; subscription: Subscription }>(
      `${this.apiUrl}/${subscriptionId}/validate-payment`,
      {}, // body vacío
      {
        headers: this.getAuthHeaders(), // 👈 aquí van los headers
        // withCredentials: true,         // 👈 habilítalo si tu auth va por cookies
      }
    );
  }
}
