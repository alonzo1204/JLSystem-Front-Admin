import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { environment } from '@environment/environments';
import { CampaignResponse } from "@/app/models/campaign.model";

@Injectable({
    providedIn: "root",
})
export class CampaignService {

    private api = `${environment.apiUrl}/campaign`;

    constructor(
        private http: HttpClient
    ) { }

    /**
     * Iniciar campaña
     */
    start(eventId: number): Observable<any> {

        return this.http.post<any>(
            `${this.api}/start`,
            {
                eventId
            }
        );

    }

    /**
     * Obtener progreso
     */
    getProgress(): Observable<CampaignResponse> {

        return this.http.get<CampaignResponse>(
            `${this.api}/progress`
        );

    }

    /**
     * Pausar
     */
    pause(): Observable<any> {

        return this.http.post(
            `${this.api}/pause`,
            {}
        );

    }

    /**
     * Reanudar
     */
    resume(): Observable<any> {

        return this.http.post(
            `${this.api}/resume`,
            {}
        );

    }

    /**
     * Cancelar
     */
    cancel(): Observable<any> {

        return this.http.post(
            `${this.api}/cancel`,
            {}
        );

    }

}