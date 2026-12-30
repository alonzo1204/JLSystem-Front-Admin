import {
  Component,
  EventEmitter,
  Output,
  TemplateRef,
  ViewChild,
  Input,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  NgbModal,
  NgbModalRef,
  NgbModalModule,
} from "@ng-bootstrap/ng-bootstrap";
import { apiErrorMessage } from "@core/helper/api-error";
import { EventService } from "@core/services/event.service";
import { Event as EventModel } from "@/app/models/event.model";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";

@Component({
  selector: "app-add-event",
  standalone: true,
  imports: [CommonModule, FormsModule, NgbModalModule],
  templateUrl: "./add-events.component.html",
})
export class AddEventComponent {
  @Input() modalRef!: NgbModalRef | any; // mantenemos compatibilidad con tu uso actual
  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();

  @ViewChild("createSuccessModal") createSuccessModal!: TemplateRef<any>;

  newEvent: EventModel & { qrEnabled: boolean } = {
    name: "",
    startDate: "",
    endDate: "",
    price: 1,
    ticketCount: 1,
    ticketsPerSlot: 1,
    description: "",
    imageUrl: "",
    status: false,
    qrEnabled: false, // 👈 switch QR
    qrOnly: false,
    raffleMode: "INCREMENTAL_POOL",
    accessType: "public",
    autoEnrollAnchor: "event_start",
  } as any;

  get canAutoEnroll() {
    return (
      this.newEvent.accessType === "subs_only" ||
      this.newEvent.accessType === "subs_and_public"
    );
  }

  uploadedFile: {
    name: string;
    size: number;
    type: string;
    url: string;
  } | null = null;
  isLoadingImage = false;
  showValidation = false;

  constructor(
    private modalService: NgbModal,
    private eventService: EventService,
    private firebaseStorage: FirebaseStorageService
  ) { }

  createEvent(): void {
    this.showValidation = true;

    const {
      name,
      startDate,
      endDate,
      price,
      ticketCount,
      ticketsPerSlot,
      imageUrl,
      accessType,
      autoEnrollAnchor,
      qrEnabled,
      description,
      status,
      raffleMode,
    } = this.newEvent as any;

    if (
      !name?.trim() ||
      !startDate ||
      !endDate ||
      price <= 0 ||
      ticketCount <= 0 ||
      ticketsPerSlot <= 0 ||
      !raffleMode
    ) {
      return;
    }

    if (!["LEGACY", "INCREMENTAL_POOL"].includes(raffleMode)) {
      alert("El sistema de tickets seleccionado no es válido.");
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      alert("La fecha de inicio no puede ser mayor que la fecha de fin.");
      return;
    }

    if (!imageUrl) {
      alert("Debes subir una imagen antes de crear el evento.");
      return;
    }

    const payload: EventModel & {
      qrEnabled: boolean;
      raffleMode: "LEGACY" | "INCREMENTAL_POOL";
    } = {
      name: String(name),
      startDate: String(startDate),
      endDate: String(endDate),
      price: Number(price),
      ticketCount: Number(ticketCount),
      ticketsPerSlot: Number(ticketsPerSlot),
      description: description ?? "",
      imageUrl: String(imageUrl),
      status: !!status,

      accessType: accessType as any,

      autoEnrollAnchor: this.canAutoEnroll
        ? (autoEnrollAnchor as any)
        : "event_start",

      qrEnabled: !!qrEnabled,
      ...(this.newEvent.qrOnly && { qrOnly: true }),

      raffleMode:
        raffleMode as "LEGACY" | "INCREMENTAL_POOL",
    };

    console.log("Payload enviado al backend:", payload);

    this.eventService.postEventList(payload as any).subscribe({
      next: (response) => {
        console.log("Evento creado:", response);

        this.created.emit();
        this.modalRef?.close?.();
        this.openSuccessModal();
      },
      error: (err) => {
        console.error("Error al crear evento:", err);
        alert(
          apiErrorMessage(err, "Error al crear el evento. Intente nuevamente.")
        );
      },
    });
  }
  private resetForm(): void {
    this.newEvent = {
      name: "",
      startDate: "",
      endDate: "",
      price: 1,
      ticketCount: 1,
      ticketsPerSlot: 1,
      description: "",
      imageUrl: "",
      status: false,
      raffleMode: "INCREMENTAL_POOL",
      qrEnabled: false, // 👈 se resetea también
      qrOnly: false,
      accessType: "public",
      autoEnrollAnchor: "event_start",
    } as any;
    this.uploadedFile = null;
    this.isLoadingImage = false;
    this.showValidation = false;
  }

  private openSuccessModal(): void {
    const successRef = this.modalService.open(this.createSuccessModal, {
      centered: true,
    });
    successRef.result.finally(() => {
      this.resetForm();
      this.modalRef?.close?.();
      this.close.emit();
    });
  }

  async onFileSelected(event: any): Promise<void> {
    const file: File = event?.target?.files?.[0];
    if (!file) return;

    this.isLoadingImage = true;
    try {
      const url = await this.firebaseStorage.uploadImage(file, "events");
      this.uploadedFile = {
        name: file.name,
        size: file.size,
        type: file.type,
        url,
      };
      this.newEvent.imageUrl = url;
    } catch (err: any) {
      alert(err?.message || "Error al subir imagen");
    } finally {
      this.isLoadingImage = false;
    }
  }
}
