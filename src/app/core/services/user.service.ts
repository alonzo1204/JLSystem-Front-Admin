import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '@environment/environments';
import { SecurityAuthService } from '@core/services/auth.service';
import { User } from '@/app/models/user.model';

export interface EntryQrTicket {

  number: string;

  qrUrl: string;

  pdfUrl?: string;
}

export interface SendEntryQrPayload {

  email: string;

  fullName: string;

  eventName: string;

  customMessage?: string;

  tickets: EntryQrTicket[];
}

@Injectable({
  providedIn: 'root'
})

export class UserService {
  private apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient, private authService: SecurityAuthService) {}

  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders().set('Authorization', `Bearer ${token}`);
  }

  // ✅ Crear usuario (sin auth, público)
  createUser(data: Partial<User>): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}`, data).pipe(
      catchError(err => {
        console.error('Error al crear usuario:', err);
        return throwError(() => err);
      })
    );
  }

  // ✅ Obtener lista de usuarios (admin)
  getUserList(): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}`, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(err => {
        console.error('Error al obtener usuarios:', err);
        return throwError(() => err);
      })
    );
  }

  // ✅ Obtener usuario por ID (admin)
  getUserById(id: number): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/${id}`, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(err => {
        console.error('Error al obtener usuario por ID:', err);
        return throwError(() => err);
      })
    );
  }

  // ✅ Actualizar usuario (admin)
  updateUser(id: number, data: Partial<User>): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, data, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(err => {
        console.error('Error al actualizar usuario:', err);
        return throwError(() => err);
      })
    );
  }

  // ✅ Eliminar usuario (admin)
  deleteUser(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(err => {
        console.error('Error al eliminar usuario:', err);
        return throwError(() => err);
      })
    );
  }

  // ✅ Obtener código por DNI (público)
  getCodeByDni(dni: string): Observable<{ code: string }> {
    return this.http.get<{ code: string }>(`${this.apiUrl}/code/${dni}`).pipe(
      catchError(err => {
        console.error('Error al obtener código por DNI:', err);
        return throwError(() => err);
      })
    );
  }

  // ✅ Obtener usuarios por código de evento (admin)
  getUsersByEventCode(eventCode: string): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/event/code/${eventCode}`, {
      headers: this.getAuthHeaders()
    }).pipe(
      catchError(err => {
        console.error('Error al obtener usuarios por código de evento:', err);
        return throwError(() => err);
      })
    );
  }

    // ==========================================
  // Enviar correo con entradas QR
  // ==========================================

  sendEntryQrEmail(
    payload: SendEntryQrPayload
  ): Observable<any> {

    return this.http.post(

      `${this.apiUrl}/send-entry-qr`,

      payload,

      {
        headers: this.getAuthHeaders()
      }

    ).pipe(

      catchError(err => {

        console.error(
          'Error enviando correo QR:',
          err
        );

        return throwError(() => err);
      })
    );
  }
}
