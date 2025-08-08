// src/app/core/services/client.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environments'

@Injectable({ providedIn: 'root' })
export class ClientService {
  private apiUrl = `${environment.apiUrl}/clients`;

  constructor(private http: HttpClient) {}

  // Registro de nuevo cliente
  register(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, data);
  }

  // Login de cliente
  login(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, data);
  }

  // Verificar email
  verifyEmail(token: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/verify-email?token=${token}`);
  }

  // Reenviar verificación
  resendVerification(data: { email: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/resend-verification`, data);
  }

  // Obtener perfil por email (autenticado)
  getProfileByEmail(): Observable<any> {
    return this.http.get(`${this.apiUrl}/profile/email`);
  }

  // Obtener perfil por id (autenticado)
  getProfileById(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/profile/${id}`);
  }

  // Actualizar perfil (autenticado)
  updateProfile(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/profile/${id}`, data);
  }

  // Cambiar contraseña
  changePassword(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/change-password/${id}`, data);
  }

  // Obtener participaciones por DNI
  getParticipationByDni(dni: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/participation/${dni}`);
  }

  // Admin: Obtener todos los clientes
  getAllClients(): Observable<any> {
    return this.http.get(`${this.apiUrl}`);
  }

  // Admin: Eliminar cliente
  deleteClient(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}
