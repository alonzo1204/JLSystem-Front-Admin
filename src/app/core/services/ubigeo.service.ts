import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, shareReplay, Observable, forkJoin } from 'rxjs';

export interface UbigeoOption {
  code: string; // INEI code (string para no perder ceros)
  name: string; // Nombre formateado (Title Case)
}

/** Estructuras RAW de tus JSON nuevos */
type DeptRaw = { inei: string; departamento: string; [k: string]: any };
type ProvRaw = { inei: string; departamento: string; provincia: string; [k: string]: any };
type DistRaw = { inei: string; departamento: string; provincia: string; distrito: string; [k: string]: any };

@Injectable({ providedIn: 'root' })
export class UbigeoService {
  private base = 'assets/ubigeo';

  private data$!: Observable<{
    departments: DeptRaw[];
    provinces: ProvRaw[];
    districts: DistRaw[];
  }>;

  constructor(private http: HttpClient) {
    // Importante: inicializar en el constructor para evitar
    // "Property 'http' is used before its initialization"
    this.data$ = forkJoin({
      departments: this.http.get<DeptRaw[]>(`${this.base}/ubigeo_departamento.json`),
      provinces: this.http.get<ProvRaw[]>(`${this.base}/ubigeo_provincia.json`),
      districts: this.http.get<DistRaw[]>(`${this.base}/ubigeo_distrito.json`),
    }).pipe(shareReplay(1));
  }

  /** Title Case simple y seguro para ES (maneja acentos y mayúsculas) */
  private titleCase(s: string): string {
    return (s || '')
      .toLowerCase()
      .replace(/\b([a-záéíóúñü])([a-záéíóúñü]*)/g, (_, a: string, b: string) => a.toUpperCase() + b);
  }

  private byNameAsc = (a: UbigeoOption, b: UbigeoOption) =>
    a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });

  /** Departamentos (ej.: LIMA, CALLAO aparece correctamente) */
  getDepartments(): Observable<UbigeoOption[]> {
    return this.data$.pipe(
      map(({ departments }) =>
        departments
          .map((d) => ({ code: String(d.inei), name: this.titleCase(d.departamento) }))
          .sort(this.byNameAsc)
      )
    );
  }

  /** Provincias filtradas por nombre de departamento (el JSON trae el campo 'departamento') */
  getProvincesByDepartment(departmentName: string): Observable<UbigeoOption[]> {
    const key = (departmentName || '').trim().toUpperCase();
    return this.data$.pipe(
      map(({ provinces }) =>
        provinces
          .filter((p) => (p.departamento || '').toUpperCase() === key)
          .map((p) => ({ code: String(p.inei), name: this.titleCase(p.provincia) }))
          .sort(this.byNameAsc)
      )
    );
  }

  /** Distritos filtrados por nombre de departamento Y provincia (según tus JSON) */
  getDistricts(departmentName: string, provinceName: string): Observable<UbigeoOption[]> {
    const dep = (departmentName || '').trim().toUpperCase();
    const prov = (provinceName || '').trim().toUpperCase();
    return this.data$.pipe(
      map(({ districts }) =>
        districts
          .filter(
            (d) =>
              (d.departamento || '').toUpperCase() === dep &&
              (d.provincia || '').toUpperCase() === prov
          )
          .map((d) => ({ code: String(d.inei), name: this.titleCase(d.distrito) }))
          .sort(this.byNameAsc)
      )
    );
  }
}
