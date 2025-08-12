import { Injectable } from '@angular/core';
import {HttpClient, HttpHeaders} from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from "@environment/environments";
import { Subscription } from '@/app/models/subscription.model';

@Injectable({
  providedIn: 'root'
})
export class SubscriptionService {
  private apiUrl = `${environment.apiUrl}/subscriptions`;

  constructor(private http: HttpClient) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token'); // token de admin
    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  create(data: { clientId: number; planId?: number; planCode?: string; startAt?: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}`, data, { headers: this.getAuthHeaders() });
  }

  listByClient(clientId: number): Observable<Subscription[]> {
    return this.http.get<Subscription[]>(`${this.apiUrl}/client/${clientId}`, { headers: this.getAuthHeaders() });
  }

  getActiveByClient(clientId: number): Observable<Subscription> {
    return this.http.get<Subscription>(`${this.apiUrl}/client/${clientId}/active`, { headers: this.getAuthHeaders() });
  }

  cancel(subscriptionId: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${subscriptionId}/cancel`, {}, { headers: this.getAuthHeaders() });
  }

  renew(subscriptionId: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${subscriptionId}/renew`, {}, { headers: this.getAuthHeaders() });
  }
}
