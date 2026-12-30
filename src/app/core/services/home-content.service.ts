import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable, map, tap } from "rxjs";
import { environment } from "@environment/environments";
import { SecurityAuthService } from "@core/services/auth.service";
import { DEFAULT_HOME_CONTENT, HomeContent } from "@/app/models/home.model";

@Injectable({ providedIn: "root" })
export class HomeContentService {
  private readonly apiUrl = `${environment.apiUrl}/home-content`;
  private readonly cacheKey = "jl_home_content";

  constructor(
    private http: HttpClient,
    private authService: SecurityAuthService
  ) {}

  /** Contenido guardado, o el predeterminado si aún no se ha configurado. */
  getContent(): Observable<HomeContent> {
    return this.http
      .get<{ content: HomeContent | null }>(this.apiUrl)
      .pipe(
        map((res) => res.content ?? structuredClone(DEFAULT_HOME_CONTENT)),
        tap((content) => this.saveCache(content))
      );
  }

  updateContent(content: HomeContent): Observable<HomeContent> {
    const headers = new HttpHeaders().set(
      "Authorization",
      `Bearer ${this.authService.getToken()}`
    );

    return this.http
      .put<{ content: HomeContent }>(this.apiUrl, content, { headers })
      .pipe(
        map((res) => res.content),
        tap((saved) => this.saveCache(saved))
      );
  }

  /** Último contenido visto en este navegador: evita esperar al backend. */
  getCached(): HomeContent | null {
    try {
      const value = JSON.parse(localStorage.getItem(this.cacheKey) ?? "null");
      const isValid =
        typeof value?.bannerDesktopUrl === "string" &&
        typeof value?.bannerMobileUrl === "string" &&
        Array.isArray(value?.galleryImages) &&
        Array.isArray(value?.eventIds);
      return isValid ? value : null;
    } catch {
      return null;
    }
  }

  private saveCache(content: HomeContent): void {
    try {
      localStorage.setItem(this.cacheKey, JSON.stringify(content));
    } catch {
      // Sin localStorage el home funciona igual, solo que sin caché
    }
  }
}
