import {HttpClient, HttpHeaders, HttpParams} from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable, catchError, throwError } from "rxjs";
import { environment } from "@environment/environments";
import { SecurityAuthService } from "@core/services/auth.service";

@Injectable({
  providedIn: "root",
})
export class PlanService {
  private apiUrl = `${environment.apiUrl}/plans`;

  constructor(
    private http: HttpClient,
    private authService: SecurityAuthService
  ) {}

  /** Obtener lista de planes */
  getPlanList(all?: boolean): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);

    let params = new HttpParams();
    if (all !== undefined) {
      params = params.set('all', String(all));
    }

    return this.http.get(`${this.apiUrl}`, { headers, params }).pipe(
      catchError((error) => {
        console.error('Error al obtener planes:', error);
        return throwError(() => error);
      })
    );
  }

  /** Crear un nuevo plan */
  createPlan(data: any): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.post(`${this.apiUrl}`, data, { headers }).pipe(
      catchError((error) => {
        console.error("Error al crear plan:", error);
        return throwError(() => error);
      })
    );
  }

  /** Actualizar un plan por ID */
  updatePlan(id: number | string, data: any): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.put(`${this.apiUrl}/${id}`, data, { headers }).pipe(
      catchError((error) => {
        console.error("Error al actualizar plan:", error);
        return throwError(() => error);
      })
    );
  }

  /** Cambiar el estado activo/inactivo de un plan */
  togglePlan(id: number | string): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.patch(`${this.apiUrl}/${id}/toggle`, {}, { headers }).pipe(
      catchError((error) => {
        console.error("Error al cambiar estado del plan:", error);
        return throwError(() => error);
      })
    );
  }

  deletePlan(id: number) {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.delete(`${this.apiUrl}/${id}`, { headers });
  }

  getActivePlans(): Observable<any> {
    return this.http.get(`${this.apiUrl}/activeList`).pipe(
      catchError((error) => {
        console.error("Error al obtener planes activos:", error);
        return throwError(() => error);
      })
    );
  }

  getPlanById(id: number | string): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.get(`${this.apiUrl}/${id}`, { headers }).pipe(
      catchError((error) => {
        console.error("Error al obtener plan por id:", error);
        return throwError(() => error);
      })
    );
  }

}
