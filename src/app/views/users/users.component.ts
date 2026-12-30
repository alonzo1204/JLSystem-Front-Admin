// src/app/views/users/users.component.ts
import { Component, OnInit, TemplateRef, ViewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NgForOf, NgIf } from "@angular/common";
import { NgbModal, NgbPagination } from "@ng-bootstrap/ng-bootstrap";

import { apiErrorCode, apiErrorMessage } from "@core/helper/api-error";
import { UserService } from "@core/services/user.service";
import { EventService } from "@core/services/event.service";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";

import { ListUsersComponent } from "@views/users/components/list-users/list-users.component";
import { EditUserComponent } from "@views/users/components/edit-users/edit-users.component";
import { AddUserComponent } from "@views/users/components/add-users/add-users.component";

import { EntryPassService } from "../../core/services/entry-pass.service";
import { firstValueFrom } from "rxjs";

import { User } from "@/app/models/user.model";
import { Event } from "@/app/models/event.model";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";
import { environment }
  from "@environment/environments";
import {
  SendEntryQrPayload
} from "@core/services/user.service";
/** Compras que el backend nunca deja eliminar: reintentar no sirve */
const PROTECTED_PURCHASE = new Set([
  "PURCHASE_HAS_BONUS",
  "SUBSCRIPTION_BONUS_PROTECTED",
  "PURCHASE_HAS_ASSIGNED_NUMBERS",
]);

@Component({
  selector: "app-users",
  templateUrl: "./users.component.html",
  styleUrls: ["./users.component.scss"],
  standalone: true,
  imports: [FormsModule, NgForOf, ListUsersComponent, NgIf, NgbPagination],
})
export class UsersComponent implements OnInit {
  users: User[] = [];
  filteredUsers: User[] = [];
  paginatedUsers: User[] = [];
  selectedEvent: any = null;
  events: Event[] = [];
  selectedEventCode: string = "";

  filter: string = "";
  currentPage: number = 1;
  itemsPerPage: number = 60;
  collectionSize: number = 0;

  modalData: any = {};
  modalRef: any;
  userIdToDelete: number | null = null;
  errorMessage: string = "";
  deleteBlocked = false;

  // Modal QR
  qrUrls: string[] = [];
  qrIndex = 0;
  qrSafeUrl?: SafeResourceUrl;

  // ⛓️ Bloquea el switch mientras generamos/subimos QR para ese userId
  qrBusy = new Set<number>();

  @ViewChild("deleteModal") deleteModal!: TemplateRef<any>;
  @ViewChild("photoModal", { static: false }) photoModal!: TemplateRef<any>;
  @ViewChild("qrModal") qrModal!: TemplateRef<any>;
  constructor(
    private userService: UserService,
    private eventService: EventService,
    private modalService: NgbModal,
    private entryPass: EntryPassService,
    private firebaseStorage: FirebaseStorageService,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
    this.loadEvents();
  }

  // ─────────────── Datos base ───────────────
  loadEvents(): void {
    this.eventService.getEventList().subscribe({
      next: (data: Event[]) => {
        this.events = data;
        if (data.length > 0) {
          this.selectedEventCode = data[0].eventCode!;
          this.loadUsersByEventCode(this.selectedEventCode);
        }
      },
      error: (err) => console.error("Error al cargar eventos:", err),
    });
  }

  loadUsersByEventCode(code: string): void {

    this.userService
      .getUsersByEventCode(code)
      .subscribe({

        next: (data: User[]) => {

          console.log(
            "USERS BACKEND:",
            data
          );

          console.log(
            "PRIMER USER:",
            data[0]
          );

          console.log(
            "SUBSCRIPTION SNAPSHOT:",
            data[0]?.subscriptionSnapshot
          );

          this.users = data;

          this.users.forEach(
            user => {
              this.checkImage(user);
            }
          );

          this.applyFilter();
        },

        error: (err) =>
          console.error(
            "Error al cargar usuarios:",
            err
          ),
      });
  }

  onEventChange(code: string): void {
    this.selectedEventCode = code;

    this.selectedEvent = this.events.find(
      e => e.eventCode === code
    );

    this.loadUsersByEventCode(code);
  }

  // ─────────────── Filtro + paginación ───────────────
  onSearchChange(): void {
    this.applyFilter();
  }

  checkImage(user: User): void {

    if (!user.paymentImage) {
      (user as any).imageStatus = "Img corrupta";
      return;
    }

    const img = new Image();

    img.crossOrigin = "anonymous";

    img.onload = () => {

      // Imagen inválida
      if (
        img.naturalWidth === 0 ||
        img.naturalHeight === 0
      ) {
        (user as any).imageStatus = "Img corrupta";
        return;
      }

      // Crear canvas
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        (user as any).imageStatus = "Img corrupta";
        return;
      }

      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;

      ctx.drawImage(img, 0, 0);

      try {

        const pixels = ctx.getImageData(
          0,
          0,
          canvas.width,
          canvas.height
        ).data;

        let nonWhitePixels = 0;

        // Revisar pixels
        for (let i = 0; i < pixels.length; i += 4) {

          const r = pixels[i];
          const g = pixels[i + 1];
          const b = pixels[i + 2];
          const a = pixels[i + 3];

          // Detectar pixels NO blancos
          if (
            a > 0 &&
            !(r > 245 && g > 245 && b > 245)
          ) {
            nonWhitePixels++;

            // Apenas encontremos suficientes, ya es válida
            if (nonWhitePixels > 100) {
              break;
            }
          }
        }

        if (nonWhitePixels <= 100) {
          (user as any).imageStatus = "Img corrupta";
        } else {
          (user as any).imageStatus = "Correcto";
        }

      } catch (error) {

        console.error("Error leyendo pixels:", error);

        // CORS o canvas bloqueado
        (user as any).imageStatus = "No verificable";
      }
    };

    img.onerror = () => {
      (user as any).imageStatus = "Img corrupta";
    };

    img.src = user.paymentImage;
  }

  applyFilter(resetPage: boolean = true): void {
    const term = this.filter.toLowerCase().trim();
    if (!term) {
      this.filteredUsers = [...this.users];
    } else {
      this.filteredUsers = this.users.filter((user) => {
        const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
        return (
          user.code?.toLowerCase().includes(term) ||
          fullName.includes(term) ||
          user.dni?.toLowerCase().includes(term) ||
          user.phone?.toLowerCase().includes(term) ||
          user.location?.toLowerCase().includes(term)
        );
      });
    }

    this.collectionSize = this.filteredUsers.length;
    if (resetPage) this.currentPage = 1;
    this.updatePaginatedUsers();
  }

  updatePaginatedUsers(): void {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    this.paginatedUsers = this.filteredUsers.slice(start, end);
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.updatePaginatedUsers();
  }

  // ─────────────── Modal de foto ───────────────
  openPhotoModal(imgUrl: string): void {
    this.modalData.paymentImage = imgUrl;
    this.modalService.open(this.photoModal, { centered: true });
  }



  // ─────────────── Switch de estado + emisión de QR ───────────────
  async onToggleUserStatus(user: User): Promise<void> {

    this.userService.updateUser(user.id!, { status: user.status }).subscribe({
      next: async () => {
        const idx = this.users.findIndex((u) => u.id === user.id);
        if (idx !== -1) this.users[idx].status = user.status;
        this.applyFilter(false);

        if (!user.status) return; // sólo cuando se activa
        if (user.isSubscriptionBonus) return; // un bonus no da entrada
        if (this.qrBusy.has(user.id!)) return;
        this.qrBusy.add(user.id!);

        try {
          const ev = this.events.find(
            (e) => e.eventCode === this.selectedEventCode
          );
          if (!ev) {
            alert("Evento no encontrado.");
            return;
          }
          if (!ev.qrEnabled) {
            //alert("Este evento no tiene QR habilitado.");
            return;
          }

          const quantity = Math.max(1, Number(user.ticketsBought || 1));
          const gen = await firstValueFrom(
            this.entryPass.generatePasses({
              eventId: ev.id!,
              userId: user.id!,
              quantity,
              purchaseId: user.id!,
            })
          );

          const newUrls: string[] = [];
          const emailTickets: any[] = [];

          for (const p of gen.passes) {

            try {

              const pdfBlob =
                await firstValueFrom(
                  this.entryPass.getTicketPdfBlob(
                    p.code
                  )
                );

              const pdfFile = this.blobToFile(
                pdfBlob,
                `${p.code}.pdf`,
                "application/pdf"
              );

              const folder =
                `entry-passes/${ev.eventCode}/${user.id}`;

              const pdfUrl =
                await this.firebaseStorage.uploadPdf(

                  pdfFile,

                  folder,

                  `${p.code}.pdf`
                );

              await firstValueFrom(
                this.entryPass.setQrUrl(
                  p.code,
                  pdfUrl
                )
              );

              newUrls.push(pdfUrl);

              // ==========================
              // Email tickets
              // ==========================

              emailTickets.push({

                number: p.code,

                qrUrl:
                  `${environment.apiUrl}/entry-passes/${p.code}/qr.svg`,

                pdfUrl,
              });

            } catch (e) {

              console.error(
                "[QR] fallo procesando pase",
                p.code,
                e
              );
            }
          }

          // Merge con los existentes en Users.imgQr
          const existing = (user.imgQr || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          const merged = Array.from(new Set([...existing, ...newUrls]));
          const imgQrString = merged.join(",");

          await firstValueFrom(

            this.userService.updateUser(
              user.id!,
              {
                imgQr: imgQrString,
                statusQr: true,
              }
            )
          );

          // ===================================
          // Payload correo
          // ===================================

          const payload = {

            email:
              user.email || "",

            fullName:
              `${user.firstName} ${user.lastName}`,

            eventName:
              ev.name || "Evento",

            customMessage:
              "Tus entradas ya están disponibles. Adjuntamos tus tickets QR para el acceso al evento.",

            tickets:
              emailTickets,
          };

          // ===================================
          // Enviar correo
          // ===================================

          this.userService
            .sendEntryQrEmail(payload)
            .subscribe({

              next: () => {

                console.log(
                  "Correo QR enviado"
                );
              },

              error: (err) => {

                console.error(
                  "Error enviando correo",
                  err
                );
              }
            });

          this.userService
            .sendEntryQrEmail(payload)

          // Refresca en memoria
          const i = this.users.findIndex((u) => u.id === user.id);
          if (i !== -1) {
            this.users[i].imgQr = imgQrString;
            (this.users[i] as any).statusQr = true;
            this.applyFilter(false);
          }
        } catch (err) {
          console.error("Error generando QR:", err);
          alert(apiErrorMessage(err, "Error generando los QR del usuario."));
        } finally {
          this.qrBusy.delete(user.id!);
        }
      },
      error: (err) => {
        // Fila nueva: el interruptor vuelve al estado guardado
        const idx = this.users.findIndex((u) => u.id === user.id);
        if (idx !== -1) this.users[idx] = { ...this.users[idx] };
        this.applyFilter(false);
        alert(
          apiErrorMessage(err, "Error al actualizar el estado del usuario.")
        );
        console.error(err);
      },
    });
  }

  // helper
  private blobToFile(
    blob: Blob,
    filename: string,
    mime = "application/pdf"
  ): File {
    try {
      return new File([blob], filename, { type: mime });
    } catch {
      (blob as any).name = filename;
      return blob as any;
    }
  }

  /** Convierte el SVG en File para reusar tu FirebaseStorageService.uploadImage */
  private svgTextToFile(svg: string, filename: string): File {
    const blob = new Blob([svg], { type: "image/svg+xml" });
    try {
      return new File([blob], filename, { type: "image/svg+xml" });
    } catch {
      (blob as any).name = filename; // fallback Safari antiguo
      return blob as any;
    }
  }

  // ─────────────── CRUD de usuario ───────────────
  openDeleteModal(userId: number): void {
    this.userIdToDelete = userId;
    this.errorMessage = "";
    this.deleteBlocked = false;
    this.modalService.open(this.deleteModal, { centered: true });
  }

  confirmDeleteUser(modalRef: any): void {
    if (!this.userIdToDelete) return;
    this.userService.deleteUser(this.userIdToDelete).subscribe({
      next: () => {
        modalRef.close();
        this.userIdToDelete = null;
        this.loadUsersByEventCode(this.selectedEventCode);
      },
      error: (err) => {
        console.error("Error al eliminar usuario:", err);
        this.deleteBlocked = PROTECTED_PURCHASE.has(apiErrorCode(err) ?? "");
        this.errorMessage = apiErrorMessage(
          err,
          "No se pudo eliminar el usuario. Intente nuevamente."
        );
      },
    });
  }

  openEditModal(user: User): void {
    const modalRef = this.modalService.open(EditUserComponent, {
      centered: true,
      size: "lg",
    });
    modalRef.componentInstance.user = { ...user };
    modalRef.componentInstance.events = this.events;
    modalRef.componentInstance.updated.subscribe(() => {
      this.loadUsersByEventCode(this.selectedEventCode);
    });
  }

  openAddModal(): void {
    const selectedEvent = this.events.find(
      (e) => e.eventCode === this.selectedEventCode
    );
    const modalRef = this.modalService.open(AddUserComponent, {
      centered: true,
      size: "lg",
    });
    modalRef.componentInstance.events = this.events;
    modalRef.componentInstance.preselectedEventId = selectedEvent?.id ?? null;
    modalRef.componentInstance.userAdded.subscribe(() => {
      this.loadUsersByEventCode(this.selectedEventCode);
    });
  }

  downloadUserReport(): void {
    const selectedEvent = this.events.find(
      (e) => e.eventCode === this.selectedEventCode
    );
    if (!selectedEvent) return;
    this.eventService.downloadUserTicketSummaryExcel(selectedEvent.id!);
  }
  openQrModal(user: User) {
    const urls = (user.imgQr || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (!urls.length) {
      alert("Este usuario no tiene QR subida aún.");
      return;
    }

    this.qrUrls = urls;
    this.qrIndex = 0;
    this.qrSafeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
      this.qrUrls[this.qrIndex]
    );
    this.modalService.open(this.qrModal, { size: "xl", centered: true });
  }

  nextQr() {
    if (!this.qrUrls.length) return;
    this.qrIndex = (this.qrIndex + 1) % this.qrUrls.length;
    this.qrSafeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
      this.qrUrls[this.qrIndex]
    );
  }

  prevQr() {
    if (!this.qrUrls.length) return;
    this.qrIndex = (this.qrIndex - 1 + this.qrUrls.length) % this.qrUrls.length;
    this.qrSafeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
      this.qrUrls[this.qrIndex]
    );
  }
}
