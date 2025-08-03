import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders, HttpParams } from "@angular/common/http";
import { Observable, catchError, throwError } from "rxjs";
import { environment } from "@environment/environments";
import { SecurityAuthService } from "./auth.service";
import {
  GenerateRaffleNumbersRequest,
  GenerateRaffleNumbersResponse,
  RaffleNumbersByDniResponse,
  RaffleNumbersResponse,
} from "@/app/models/raffleNumber.model";

@Injectable({
  providedIn: "root",
})
export class RaffleNumberService {
  private apiUrl = `${environment.apiUrl}/raffle-numbers`;

  constructor(
    private http: HttpClient,
    private authService: SecurityAuthService
  ) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders().set("Authorization", `Bearer ${token}`);
  }

  generateRaffleNumbers(
    data: GenerateRaffleNumbersRequest
  ): Observable<GenerateRaffleNumbersResponse> {
    return this.http
      .post<GenerateRaffleNumbersResponse>(
        `${this.apiUrl}/generate-raffle-numbers`,
        data,
        { headers: this.getHeaders() }
      )
      .pipe(
        catchError((error) => {
          console.error("Error al generar números:", error);
          return throwError(() => error);
        })
      );
  }

  getRaffleNumbers(
    eventId: number,
    code?: string
  ): Observable<RaffleNumbersResponse> {
    let params = new HttpParams().set("eventId", eventId.toString());
    if (code) {
      params = params.set("code", code);
    }

    return this.http
      .get<RaffleNumbersResponse>(`${this.apiUrl}/raffle-numbers`, {
        headers: this.getHeaders(),
        params,
      })
      .pipe(
        catchError((error) => {
          console.error("Error al obtener números:", error);
          return throwError(() => error);
        })
      );
  }

  downloadRaffleNumbersExcel(eventId: number): void {
    const token = this.authService.getToken(); // Solo si usas autenticación
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);
    const url = `${this.apiUrl}/raffle-numbers/export?eventId=${eventId}`;

    this.http.get(url, { headers, responseType: "blob" }).subscribe((blob) => {
      const link = document.createElement("a");
      const urlBlob = window.URL.createObjectURL(blob);
      link.href = urlBlob;
      link.download = `tickets_evento_${eventId}.xlsx`;
      link.click();
      link.remove();
    });
  }

  getTicketsByDni(
    dni: string,
    eventId?: number
  ): Observable<RaffleNumbersByDniResponse> {
    let params = new HttpParams().set("dni", dni);
    if (eventId) {
      params = params.set("eventId", eventId.toString());
    }

    return this.http
      .get<RaffleNumbersByDniResponse>(`${this.apiUrl}/by-dni`, {
        headers: this.getHeaders(),
        params,
      })
      .pipe(
        catchError((error) => {
          console.error("Error al obtener tickets por DNI:", error);
          return throwError(() => error);
        })
      );
  }
}
