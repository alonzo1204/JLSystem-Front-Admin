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
  ) {}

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
    } = this.newEvent as any;

    // Validaciones mínimas
    if (
      !name?.trim() ||
      !startDate ||
      !endDate ||
      price <= 0 ||
      ticketCount <= 0 ||
      ticketsPerSlot <= 0
    )
      return;
    if (new Date(startDate) > new Date(endDate)) return;
    if (!imageUrl) {
      alert("Debes subir una imagen antes de crear el evento.");
      return;
    }

    // Payload tal cual lo espera el back (incluyendo qrEnabled)
    const payload: EventModel & { qrEnabled: boolean } = {
      name: String(name),
      startDate: String(startDate), // YYYY-MM-DD
      endDate: String(endDate),
      price: Number(price),
      ticketCount: Number(ticketCount),
      ticketsPerSlot: Number(ticketsPerSlot),
      description: description ?? "",
      imageUrl: String(imageUrl),
      status: !!status,
      accessType: accessType as any, // "public" | "subs_and_public" | "subs_only"
      autoEnrollAnchor: this.canAutoEnroll
        ? (autoEnrollAnchor as any)
        : "event_start",
      qrEnabled: !!qrEnabled, // 👈 ahora sí viaja al backend
    };

    this.eventService.postEventList(payload as any).subscribe({
      next: () => {
        this.created.emit();
        // Cierra el modal principal y abre el de éxito (como ya lo tenías)
        this.modalRef?.close?.();
        this.openSuccessModal();
      },
      error: (err) => {
        console.error("Error al crear evento:", err);
        alert("Error al crear el evento. Intente nuevamente.");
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
      qrEnabled: false, // 👈 se resetea también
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
