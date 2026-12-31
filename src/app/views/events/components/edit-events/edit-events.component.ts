import {
  Component,
  Input,
  Output,
  EventEmitter,
  ViewChild,
  TemplateRef,
  OnChanges,
  SimpleChanges,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";

import { apiErrorMessage } from "@core/helper/api-error";
import { EventService } from "@core/services/event.service";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { Event as EventModel } from "@/app/models/event.model";

@Component({
  selector: "app-edit-event",
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: "./edit-events.component.html",
})
export class EditEventComponent implements OnChanges {
  /** El evento a editar (inyectado por el padre) */
  @Input() selectedEvent!: EventModel & { qrEnabled?: boolean };
  /** Si lo abres dentro de un modal (NgbModal.open), puedes pasarlo para cerrarlo */
  @Input() modalRef!: any;
  @Input() isLoadingImage: boolean = false;

  @Output() close = new EventEmitter<void>();
  @Output() updated = new EventEmitter<void>();

  @ViewChild("updateSuccessModal") updateSuccessModal!: TemplateRef<any>;

  // UI state
  showValidation = false;
  isSaving = false;
  errorMessage: string | null = null;

  /** null mientras no se conoce: el listado no lo incluye */
  qrOnly: boolean | null = null;
  private savedQrOnly: boolean | null = null;

  // Vista previa de nueva imagen
  uploadedFile: {
    name: string;
    size: number;
    type: string;
    url: string;
  } | null = null;

  // Select options
  accessTypes = [
    { value: "public", label: "Sólo público" },
    { value: "subs_and_public", label: "Suscriptores + Público" },
    { value: "subs_only", label: "Sólo suscriptores" },
  ];

  anchors = [
    { value: "event_start", label: "Inicio del evento" },
    { value: "now", label: "Ahora" },
  ];

  constructor(
    private modalService: NgbModal,
    private eventService: EventService,
    private firebaseStorage: FirebaseStorageService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    // Asegura boolean definido para el binding del switch
    if (
      this.selectedEvent &&
      typeof this.selectedEvent.qrEnabled === "undefined"
    ) {
      this.selectedEvent.qrEnabled = false;
    }
    if (changes["selectedEvent"] && this.selectedEvent?.id) {
      this.loadModality(this.selectedEvent.id);
    }
  }

  private loadModality(id: number): void {
    this.qrOnly = this.savedQrOnly = null;
    this.eventService.getEventById(id).subscribe({
      next: (event) => {
        if (this.selectedEvent.id !== id) return;
        this.qrOnly = this.savedQrOnly = event.qrOnly === true;
      },
      error: (err) => {
        this.errorMessage = apiErrorMessage(
          err,
          "No se pudo consultar si el evento es solo QR. Esa opción no se podrá cambiar."
        );
      },
    });
  }

  get modalityChanged(): boolean {
    return this.qrOnly !== this.savedQrOnly;
  }

  get hasRaffleNumbers(): boolean {
    return (
      !!this.selectedEvent.ticketsGenerated ||
      Number(this.selectedEvent.raffleCurrentCapacity) > 0
    );
  }

  get canAutoEnroll(): boolean {
    return (
      this.selectedEvent?.accessType === "subs_only" ||
      this.selectedEvent?.accessType === "subs_and_public"
    );
  }

  /** Subir imagen a Firebase y setear preview */
  async onFileSelected(event: any) {
    const file: File = event.target.files?.[0];
    if (!file) return;

    this.isLoadingImage = true;
    this.errorMessage = null;

    try {
      const url = await this.firebaseStorage.uploadImage(file, "events");
      this.uploadedFile = {
        name: file.name,
        size: file.size,
        type: file.type,
        url,
      };
    } catch (err: any) {
      this.errorMessage = err?.message || "Error al subir imagen";
    } finally {
      this.isLoadingImage = false;
    }
  }

  /** Guardar cambios */
  updateEvent(): void {
    this.showValidation = true;
    this.errorMessage = null;

    if (
      !this.selectedEvent?.name?.trim() ||
      !this.selectedEvent?.startDate ||
      !this.selectedEvent?.endDate ||
      this.selectedEvent?.price == null ||
      this.selectedEvent?.ticketCount == null ||
      this.selectedEvent?.ticketsPerSlot == null ||
      !this.selectedEvent?.accessType ||
      !this.selectedEvent?.autoEnrollAnchor
    ) {
      return;
    }

    const start = new Date(this.selectedEvent.startDate);
    const end = new Date(this.selectedEvent.endDate);
    if (end < start) {
      this.errorMessage =
        "La fecha de fin no puede ser anterior a la fecha de inicio.";
      return;
    }

    const payload: Partial<EventModel & { qrEnabled: boolean }> = {
      name: this.selectedEvent.name,
      startDate: this.selectedEvent.startDate,
      endDate: this.selectedEvent.endDate,
      price: Number(this.selectedEvent.price),
      ticketCount: Number(this.selectedEvent.ticketCount),
      ticketsPerSlot: Number(this.selectedEvent.ticketsPerSlot),
      description: this.selectedEvent.description ?? "",
      imageUrl: this.uploadedFile?.url || this.selectedEvent.imageUrl || "",
      status: !!this.selectedEvent.status,
      accessType: this.selectedEvent.accessType as any,
      autoEnrollAnchor: this.canAutoEnroll
        ? (this.selectedEvent.autoEnrollAnchor as any)
        : "event_start",
      qrEnabled: !!this.selectedEvent.qrEnabled, // 👈 incluir siempre el boolean
      ...(this.modalityChanged && { qrOnly: !!this.qrOnly }),
    };

    this.isSaving = true;

    // Usa el método que tengas en tu servicio (ajusta si tu nombre difiere)
    this.eventService.updateEvent(this.selectedEvent.id!, payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.updated.emit();
        this.modalRef?.close?.();
        const ref = this.modalService.open(this.updateSuccessModal, {
          centered: true,
        });
        ref.result.finally(() => {
          this.modalRef?.close?.();
          this.close.emit();
        });
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = apiErrorMessage(
          err,
          "Error al actualizar el evento. Intente nuevamente."
        );
        console.error("Error al actualizar evento:", err);
      },
    });
  }
}
