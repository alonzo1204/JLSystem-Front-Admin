// src/app/core/services/brands.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '@environment/environments';

export interface Brand {
  name: string;
}

@Injectable({ providedIn: 'root' })
export class BrandsService {
  private baseUrl = `${environment.apiUrl}/brands`;

  constructor(private http: HttpClient) {}

  /** Ajusta este método a cómo guardas el token admin (localStorage/Service) */
  private getAuthHeaders(): HttpHeaders {
    const token =
      localStorage.getItem('adminToken') ||
      localStorage.getItem('token') ||
      '';
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    });
  }

  /**
   * Devuelve siempre un string[] de marcas.
   * Soporta respuestas:
   * - { brands: string[] }
   * - { brands: Brand[] }     (Brand = { name: string })
   * - string[]
   * - Brand[]
   */
  list(): Observable<string[]> {
    return this.http.get<any>(this.baseUrl, { headers: this.getAuthHeaders() }).pipe(
      map((res) => {
        // Logs útiles si quieres ver formatos reales
        console.log('[BrandsService] GET /brands raw:', res);

        // Acepta {brands: ...} o el propio array
        const payload = res?.brands ?? res;

        // Normaliza a array
        const arr = Array.isArray(payload) ? payload : [];

        // Mapea a nombres (string)
        const names = arr
          .map((item: any) => (typeof item === 'string' ? item : item?.name))
          .filter((n: any): n is string => typeof n === 'string' && n.trim().length > 0)
          .map((n: string) => n.trim());

        // Únicos, ordenados
        const uniqueSorted = Array.from(new Set(names)).sort((a, b) =>
          a.localeCompare(b, 'es', { sensitivity: 'base' })
        );

        console.log('[BrandsService] parsed brands:', uniqueSorted);
        return uniqueSorted;
      })
    );
  }

  create(name: string): Observable<Brand> {
    return this.http.post<Brand>(
      this.baseUrl,
      { name },
      { headers: this.getAuthHeaders() }
    );
  }

  /** Opcional: eliminar */
  delete(name: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${encodeURIComponent(name)}`, {
      headers: this.getAuthHeaders(),
    });
  }
}
