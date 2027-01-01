import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable, computed, inject, signal } from "@angular/core";
import { Observable, map, tap } from "rxjs";
import { environment } from "@environment/environments";
import { SecurityAuthService } from "@core/services/auth.service";
import type {
  SellerDeclaration,
  SubmissionCounts,
  SubmissionInput,
  SubmissionStatus,
  VehicleSubmission,
} from "@/app/models/vehicle-submission.model";

/** Motos que los clientes piden publicar y que el administrador aprueba */
@Injectable({ providedIn: "root" })
export class VehicleSubmissionService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(SecurityAuthService);
  private readonly url = `${environment.apiUrl}/vehicle-submissions`;

  /** Anuncios del cliente con sesión */
  readonly mine = signal<VehicleSubmission[]>([]);
  /** Respuestas que todavía no vio en su perfil */
  readonly news = computed(() =>
    this.mine().filter(
      (item) => !item.clientSeenAt && (item.status === "APPROVED" || item.status === "REJECTED")
    )
  );
  /** Totales para el menú y las pestañas del panel */
  readonly counts = signal<SubmissionCounts>({ pending: 0, approved: 0, rejected: 0 });

  // ---------- cliente ----------

  loadMine(): Observable<VehicleSubmission[]> {
    return this.http
      .get<VehicleSubmission[]>(`${this.url}/mine`, this.options())
      .pipe(tap((items) => this.mine.set(items)));
  }

  brands(): Observable<string[]> {
    return this.http
      .get<{ brands: string[] }>(`${this.url}/brands`, this.options())
      .pipe(map((res) => res.brands));
  }

  declaration(): Observable<SellerDeclaration> {
    return this.http.get<SellerDeclaration>(`${this.url}/declaration`);
  }

  send(data: SubmissionInput & { declarationVersion: string }, id?: number): Observable<VehicleSubmission> {
    return id
      ? this.http.put<VehicleSubmission>(`${this.url}/${id}`, data, this.options())
      : this.http.post<VehicleSubmission>(this.url, data, this.options());
  }

  withdraw(id: number): Observable<VehicleSubmission> {
    return this.http.post<VehicleSubmission>(`${this.url}/${id}/withdraw`, {}, this.options());
  }

  markSeen(): Observable<unknown> {
    return this.http.post(`${this.url}/mine/seen`, {}, this.options());
  }

  // ---------- administrador ----------

  list(status: SubmissionStatus): Observable<VehicleSubmission[]> {
    return this.http.get<VehicleSubmission[]>(this.url, {
      ...this.options(),
      params: { status },
    });
  }

  loadCounts(): void {
    this.http.get<SubmissionCounts>(`${this.url}/counts`, this.options()).subscribe({
      next: (counts) => this.counts.set(counts),
      // El aviso del menú es opcional
      error: () => {},
    });
  }

  approve(item: VehicleSubmission): Observable<unknown> {
    return this.http.post(
      `${this.url}/${item.id}/approve`,
      { revision: item.revision },
      this.options()
    );
  }

  reject(item: VehicleSubmission, reason: string): Observable<unknown> {
    return this.http.post(
      `${this.url}/${item.id}/reject`,
      { revision: item.revision, reason },
      this.options()
    );
  }

  private options() {
    return {
      headers: new HttpHeaders({ Authorization: `Bearer ${this.auth.getToken()}` }),
    };
  }
}
