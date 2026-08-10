import { Injectable, inject } from "@angular/core";
import { HttpClient, HttpParams, HttpHeaders } from "@angular/common/http";
import { environment } from "../../../environments/environments";
import { firstValueFrom } from "rxjs";

export interface EntryPassEvent {
  id: number;
  name?: string | null;
  eventCode?: string | null;
  imageUrl?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  price?: number;
  ticketsPerSlot?: number | null;
  status?: boolean;
}

export interface EntryPass {
  id: number;
  eventId: number;
  userDni?: string | null;
  purchaseId?: number | null;
  code: string;
  status: "UNUSED" | "USED" | "VOID";
  createdAt?: string;
  usedAt?: string | null;
  qrUrl?: string | null;

  event?: EntryPassEvent;

  _open?: boolean;
}

export interface MyRaffleTicket {
  id: number;
  number: string; // ← ESTE ES EL TICKET REAL
  code: string;
  createdAt?: string;
}

export interface MyRaffleEvent {
  event: {
    id: number;
    eventCode?: string;
    name?: string;
    imageUrl?: string;
    startDate?: string;
    endDate?: string;
  };

  totalTickets: number;

  tickets: MyRaffleTicket[];

  _open?: boolean;
}

export interface MyRaffleTicketsResponse {
  totalEvents: number;
  events: MyRaffleEvent[];
}

@Injectable({ providedIn: "root" })
export class EntryPassService {
  private http = inject(HttpClient);
  private base = environment.apiUrl.replace(/\/$/, "");

  private getToken(): string {
    return (
      localStorage.getItem("token") || sessionStorage.getItem("token") || ""
    );
  }

  private getLocalIdentity(): { clientId?: number; dni?: string } {
    try {
      const raw = localStorage.getItem("clientData");
      if (!raw) return {};
      const obj = JSON.parse(raw);
      const clientId = Number(obj?.id);
      const dni = typeof obj?.dni === "string" ? obj.dni : undefined;
      return {
        clientId:
          Number.isFinite(clientId) && clientId > 0 ? clientId : undefined,
        dni,
      };
    } catch {
      return {};
    }
  }

  private authHeaders(): { headers: HttpHeaders } {
    const token = this.getToken();
    const headers = new HttpHeaders(
      token ? { Authorization: `Bearer ${token}` } : {}
    );
    return { headers };
  }

  // ================= Admin / Back =================

  generatePasses(payload: {
    eventId: number;
    userId: number;
    quantity: number;
    purchaseId?: number;
  }) {
    return this.http.post<{ passes: EntryPass[] }>(
      `${this.base}/entry-passes/generate`,
      payload,
      this.authHeaders()
    );
  }

  getLabeledSvgFromBackend(code: string) {
    const url = `${this.base}/entry-passes/${encodeURIComponent(code)}/qr.svg`;
    return this.http.get(url, { responseType: "text", ...this.authHeaders() });
  }

  setQrUrl(code: string, qrUrl: string) {
    return this.http.patch<{ ok: true; code: string; qrUrl: string }>(
      `${this.base}/entry-passes/${encodeURIComponent(code)}/qr-url`,
      { qrUrl },
      this.authHeaders()
    );
  }

  // ================= PDFs (usuario) =================

  /** Obtiene el PDF del ticket del usuario actual (con query auth + headers) */
  // (ADMIN) blob de ticket por código -> usa /:code
  getTicketPdfBlob(code: string) {
    const url = `${this.base}/entry-passes/${encodeURIComponent(
      code
    )}/ticket.pdf?download=0`;
    return this.http.get(url, { responseType: "blob", ...this.authHeaders() });
  }

  // (CLIENTE) blob de ticket propio -> usa /me/:code
  getMyTicketPdfBlob(code: string) {
    const u = new URL(
      `${this.base}/entry-passes/me/${encodeURIComponent(code)}/ticket.pdf`
    );
    u.searchParams.set("download", "0");

    const t = this.getToken();
    if (t) u.searchParams.set("auth", t);

    const { clientId, dni } = this.getLocalIdentity();
    if (clientId) u.searchParams.set("clientId", String(clientId));
    if (dni) u.searchParams.set("dni", dni);

    return this.http.get(u.toString(), {
      responseType: "blob",
      ...this.authHeaders(),
    });
  }

  // Abre el PDF en nueva pestaña usando Blob + ObjectURL (CLIENTE)
  async openMyTicketPdfWindow(code: string, filename?: string) {
    const blob = await firstValueFrom(this.getMyTicketPdfBlob(code));
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  // Fuerza descarga del PDF (CLIENTE)
  async downloadMyTicketPdf(code: string, filename?: string) {
    const blob = await firstValueFrom(this.getMyTicketPdfBlob(code));
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename || `${code}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /** Abre un PDF con TODOS los tickets del usuario (filtro opcional por eventId) */
  openMyTicketsPdf(eventId?: number) {
    const url = new URL(`${this.base}/entry-passes/me/tickets.pdf`);
    url.searchParams.set("download", "0");

    const t = this.getToken();
    if (t) url.searchParams.set("auth", t);

    const { clientId, dni } = this.getLocalIdentity();
    if (clientId) url.searchParams.set("clientId", String(clientId));
    if (dni) url.searchParams.set("dni", dni);
    if (eventId) url.searchParams.set("eventId", String(eventId));

    window.open(url.toString(), "_blank");
  }

  // ================= Mis tickets =================

  getMyTickets(filters?: { eventId?: number; status?: string }) {
    let params = new HttpParams();
    if (filters?.eventId)
      params = params.set("eventId", String(filters.eventId));
    if (filters?.status) params = params.set("status", filters.status);

    const { clientId, dni } = this.getLocalIdentity();
    if (clientId) params = params.set("clientId", String(clientId));
    if (dni) params = params.set("dni", dni);

    return this.http.get<{ data: EntryPass[] }>(
      `${this.base}/entry-passes/me`,
      { params, ...this.authHeaders() }
    );
  }

  /**
   * Como <img [src]> no manda headers, devolvemos una URL con query auth
   * para puntos como /me/:code/qr.svg que sí renderizan en <img>
   */
  myQrSrc(code: string, qrUrl: string | null | undefined) {
    const url = (qrUrl || "").trim().toLowerCase();

    if (
      url &&
      !url.endsWith(".pdf") &&
      !/\.pdf(\?|#|$)/i.test(url) &&
      /\.(svg|png|jpg|jpeg|webp)(\?|#|$)/i.test(url)
    ) {
      return qrUrl as string;
    }

    const u = new URL(
      `${this.base}/entry-passes/me/${encodeURIComponent(code)}/qr.svg`
    );

    const t = this.getToken();
    if (t) u.searchParams.set("auth", t);

    const { clientId, dni } = this.getLocalIdentity();
    if (clientId) u.searchParams.set("clientId", String(clientId));
    if (dni) u.searchParams.set("dni", dni);

    return u.toString();
  }


// ================= Mis raffle tickets =================

getMyRaffleTickets(dni: string) {

  return this.http.get<MyRaffleTicketsResponse>(
    `${this.base}/raffle-numbers/dni/${dni}`,
    this.authHeaders()
  );
}

  // ================= Estado / canje =================

  status(code: string) {
    return this.http.get<{
      ok: boolean;
      status: "UNUSED" | "USED" | "VOID";
      usedAt?: string;
  
      // 🔥 AGREGAMOS ESTO
      event?: EntryPassEvent;
    }>(
      `${this.base}/entry-passes/${encodeURIComponent(code)}/status`,
      this.authHeaders()
    );
  }
  
  redeem(code: string) {
    return this.http.post<{
      ok: true;
      code: string;
      usedAt: string;
  
      // 🔥 AGREGAMOS ESTO
      event?: EntryPassEvent;
    }>(
      `${this.base}/entry-passes/${encodeURIComponent(code)}/redeem`,
      {},
      this.authHeaders()
    );
  }
  
}
