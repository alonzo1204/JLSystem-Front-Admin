// src/app/services/entry-pass.service.ts
import { Injectable, inject } from "@angular/core";
import { HttpClient, HttpParams } from "@angular/common/http";
import { environment } from "../../../environments/environments";
import {
  getStorage,
  ref,
  uploadString,
  getDownloadURL,
} from "@angular/fire/storage";

export interface EntryPass {
  id: number;
  eventId: number;
  userId: number;
  purchaseId: number;
  code: string;
  status: "UNUSED" | "USED" | "VOID";
  storagePath: string;
  qrUrl: string | null;
  createdAt?: string;
}

@Injectable({ providedIn: "root" })
export class EntryPassService {
  private http = inject(HttpClient);
  private storage = getStorage();
  private base = environment.apiUrl.replace(/\/$/, ""); // por si acaso

  // --- Admin ---
  generatePasses(payload: {
    eventId: number;
    userId: number;
    quantity: number;
    purchaseId?: number;
  }) {
    return this.http.post<{ passes: EntryPass[] }>(
      `${this.base}/entry-passes/generate`,
      payload
    );
  }

  getLabeledSvgFromBackend(code: string) {
    return this.http.get(
      `${this.base}/entry-passes/${encodeURIComponent(code)}/qr.svg`,
      { responseType: "text" }
    );
  }

  async uploadSvgToStorage(storagePath: string, svg: string): Promise<string> {
    const fileRef = ref(this.storage, storagePath);
    await uploadString(fileRef, svg, "raw", {
      contentType: "image/svg+xml",
      cacheControl: "public, max-age=31536000, immutable",
    });
    return await getDownloadURL(fileRef);
  }

  setQrUrl(code: string, qrUrl: string) {
    return this.http.patch<{ ok: true; code: string; qrUrl: string }>(
      `${this.base}/entry-passes/${encodeURIComponent(code)}/qr-url`,
      { qrUrl }
    );
  }

  openTicketPdf(code: string) {
    window.open(
      `${this.base}/entry-passes/${encodeURIComponent(
        code
      )}/ticket.pdf?download=0`,
      "_blank"
    );
  }

  openPurchasePdf(purchaseId: number) {
    window.open(
      `${this.base}/entry-passes/by-purchase/${purchaseId}/tickets.pdf?download=0`,
      "_blank"
    );
  }

  // --- “Mis tickets” (por purchaseId del token) ---
  getMyTickets(filters?: { eventId?: number; status?: string }) {
    let params = new HttpParams();
    if (filters?.eventId)
      params = params.set("eventId", String(filters.eventId));
    if (filters?.status) params = params.set("status", filters.status);
    return this.http.get<{ data: EntryPass[] }>(
      `${this.base}/entry-passes/me`,
      { params }
    );
  }

  myQrSrc(code: string, qrUrl: string | null) {
    return (
      qrUrl || `${this.base}/entry-passes/me/${encodeURIComponent(code)}/qr.svg`
    );
  }

  openMyTicketPdf(code: string) {
    window.open(
      `${this.base}/entry-passes/me/${encodeURIComponent(
        code
      )}/ticket.pdf?download=0`,
      "_blank"
    );
  }

  openMyTicketsPdf(eventId?: number) {
    const url = new URL(`${this.base}/entry-passes/me/tickets.pdf`);
    url.searchParams.set("download", "0");
    if (eventId) url.searchParams.set("eventId", String(eventId));
    window.open(url.toString(), "_blank");
  }
}
