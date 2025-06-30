import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable} from 'rxjs';
import { environment } from '@environment/environments';
import { SecurityAuthService } from '@core/services/auth.service';

@Injectable({
    providedIn: 'root'
})
export class UploadService {
    private apiUrl = `${environment.apiUrl}/military-units/upload`;

    constructor(private http: HttpClient, private authService: SecurityAuthService) { }

    uploadFile(file: File): Observable<{ success: boolean, imageUrl?: string }> {
        const token = this.authService.getToken();
        const headers = new HttpHeaders({
            Authorization: `Bearer ${token}`
        });

        const formData = new FormData();
        formData.append('file', file);

        return this.http.post<{ success: boolean, imageUrl?: string }>(
            this.apiUrl,
            formData,
            { headers } //  headers
        );
    }
}
