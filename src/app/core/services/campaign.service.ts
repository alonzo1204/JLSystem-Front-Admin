import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable } from "rxjs";
import { environment } from '@environment/environments';
import { SecurityAuthService } from "@core/services/auth.service";
import { CampaignResponse } from "@/app/models/campaign.model";

@Injectable({
    providedIn: "root",
})
export class CampaignService {

    private api = `${environment.apiUrl}/campaign`;

    constructor(
        private http: HttpClient,
        private authService: SecurityAuthService
    ) { }

    /** Las rutas de campaña exigen sesión de administrador */
    private options() {
        return {
            headers: new HttpHeaders().set(
                "Authorization",
                `Bearer ${this.authService.getToken()}`
            ),
        };
    }

    /**
     * Iniciar campaña
     */
    start(eventId: number): Observable<any> {

        return this.http.post<any>(
            `${this.api}/start`,
            {
                eventId
            },
            this.options()
        );

    }

    /**
     * Obtener progreso
     */
    getProgress(): Observable<CampaignResponse> {

        return this.http.get<CampaignResponse>(
            `${this.api}/progress`,
            this.options()
        );

    }

    /**
     * Pausar
     */
    pause(): Observable<any> {

        return this.http.post(
            `${this.api}/pause`,
            {},
            this.options()
        );

    }

    /**
     * Reanudar
     */
    resume(): Observable<any> {

        return this.http.post(
            `${this.api}/resume`,
            {},
            this.options()
        );

    }

    /**
     * Cancelar
     */
    cancel(): Observable<any> {

        return this.http.post(
            `${this.api}/cancel`,
            {},
            this.options()
        );

    }

}