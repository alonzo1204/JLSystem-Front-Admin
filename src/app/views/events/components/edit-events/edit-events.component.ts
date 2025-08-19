import {
  Component,
  Input,
  Output,
  EventEmitter,
  ViewChild,
  TemplateRef,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";

import { EventService } from "@core/services/event.service";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { Event as EventModel } from "@/app/models/event.model";

@Component({
  selector: "app-edit-event",
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: "./edit-events.component.html",
})
export class EditEventComponent {
  /** El evento a editar (inyectado por el padre) */
  @Input() selectedEvent!: EventModel;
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

    const payload: Partial<EventModel> = {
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
      autoEnrollAnchor: this.selectedEvent.autoEnrollAnchor as any,
    };

    this.isSaving = true;

    this.eventService.updateEvent(this.selectedEvent.id!, payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.updated.emit();
        this.modalRef.close();
        // Mostrar éxito y cerrar
        const ref = this.modalService.open(this.updateSuccessModal, {
          centered: true,
        });
        ref.result.finally(() => {
          if (this.modalRef) this.modalRef.close();
          this.close.emit();
        });
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage =
          err?.error?.message ||
          "Error al actualizar el evento. Intente nuevamente.";
        console.error("Error al actualizar evento:", err);
      },
    });
  }
}
