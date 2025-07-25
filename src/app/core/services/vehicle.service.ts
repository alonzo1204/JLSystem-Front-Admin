import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable, catchError, throwError } from "rxjs";
import { environment } from "@environment/environments";
import { SecurityAuthService } from "@core/services/auth.service";
import { Vehicle } from "@/app/models/vehicle.model";

@Injectable({
  providedIn: "root",
})
export class VehicleService {
  private apiUrl = `${environment.apiUrl}/vehicles`;

  constructor(
    private http: HttpClient,
    private authService: SecurityAuthService
  ) {}

  getUsedVehicleList(): Observable<Vehicle[]> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http
      .get<Vehicle[]>(`${this.apiUrl}/used-vehicles`, { headers })
      .pipe(
        catchError((error) => {
          console.error("Error al obtener lista de vehículos:", error);
          return throwError(() => error);
        })
      );
  }

  getNewVehicleList(): Observable<Vehicle[]> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http
      .get<Vehicle[]>(`${this.apiUrl}/new-vehicles`, { headers })
      .pipe(
        catchError((error) => {
          console.error("Error al obtener lista de vehículos:", error);
          return throwError(() => error);
        })
      );
  }

  getUsedPublicVehicleList(): Observable<Vehicle[]> {
    return this.http.get<Vehicle[]>(`${this.apiUrl}/used-public-vehicles`).pipe(
      catchError((error) => {
        console.error("Error al obtener lista pública de vehículos:", error);
        return throwError(() => error);
      })
    );
  }

  getNewPublicVehicleList(): Observable<Vehicle[]> {
    return this.http.get<Vehicle[]>(`${this.apiUrl}/new-public-vehicles`).pipe(
      catchError((error) => {
        console.error("Error al obtener lista pública de vehículos:", error);
        return throwError(() => error);
      })
    );
  }

  createVehicle(data: Vehicle): Observable<Vehicle> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders()
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");

    return this.http.post<Vehicle>(this.apiUrl, data, { headers }).pipe(
      catchError((error) => {
        console.error("Error al registrar vehículo:", error);
        return throwError(() => error);
      })
    );
  }

  updateVehicle(id: number, data: Partial<Vehicle>): Observable<Vehicle> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http
      .put<Vehicle>(`${this.apiUrl}/${id}`, data, { headers })
      .pipe(
        catchError((error) => {
          console.error("Error al actualizar vehículo:", error);
          return throwError(() => error);
        })
      );
  }

  deleteVehicle(id: number): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.delete(`${this.apiUrl}/${id}`, { headers }).pipe(
      catchError((error) => {
        console.error("Error al eliminar vehículo:", error);
        return throwError(() => error);
      })
    );
  }
}
