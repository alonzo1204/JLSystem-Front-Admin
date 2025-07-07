import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable, catchError, throwError } from "rxjs";
import { environment } from "@environment/environments";
import { SecurityAuthService } from "@core/services/auth.service";

@Injectable({
  providedIn: "root",
})
export class EventService {
  private apiUrl = `${environment.apiUrl}/events`;

  constructor(
    private http: HttpClient,
    private authService: SecurityAuthService
  ) {}

  getEventList(): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.get(`${this.apiUrl}`, { headers }).pipe(
      catchError((error) => {
        console.error("Error al obtener lista:", error);
        return throwError(() => error);
      })
    );
  }

  updateEvent(id: number, data: any): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.put(`${this.apiUrl}/${id}`, data, { headers }).pipe(
      catchError((error) => {
        console.error("Error al actualizar la miembro evento:", error);
        return throwError(() => error);
      })
    );
  }

  postEventList(data: any): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders()
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");

    return this.http.post(`${this.apiUrl}`, data, { headers }).pipe(
      catchError((error) => {
        console.error("Error al registrar una nuevo evento:", error);
        return throwError(() => error);
      })
    );
  }

  deleteEvent(id: number): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.delete(`${this.apiUrl}/${id}`, { headers }).pipe(
      catchError((error) => {
        console.error("Error al eliminar evento:", error);
        return throwError(() => error);
      })
    );
  }

  getPublicEventList(): Observable<any> {
    return this.http.get(`${this.apiUrl}/public-events`).pipe(
      catchError((error) => {
        console.error("Error al obtener lista pública de eventos:", error);
        return throwError(() => error);
      })
    );
  }

  getAvailableTickets(eventId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/available-tickets/${eventId}`).pipe(
      catchError((error) => {
        console.error("Error al obtener tickets disponibles:", error);
        return throwError(() => error);
      })
    );
  }
}
