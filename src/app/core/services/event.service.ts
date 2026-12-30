import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable, catchError, throwError } from "rxjs";
import { environment } from "@environment/environments";
import { SecurityAuthService } from "@core/services/auth.service";
import { Event as EventModel } from "@/app/models/event.model";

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

  /** Detalle: a diferencia del listado, incluye qrOnly. */
  getEventById(id: number): Observable<EventModel> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.get<EventModel>(`${this.apiUrl}/${id}`, { headers });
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

  /** Cambia solo el flyer, sin tocar el resto del evento. */
  updateEventImage(id: number, imageUrl: string): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.patch(
      `${this.apiUrl}/${id}/image`,
      { imageUrl },
      { headers }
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

  downloadUserTicketSummaryExcel(eventId: number): void {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);
    const url = `${this.apiUrl}/${eventId}/user-ticket-summary/export`;

    this.http.get(url, { headers, responseType: "blob" }).subscribe((blob) => {
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `reporte_evento_${eventId}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    });
  }
}
