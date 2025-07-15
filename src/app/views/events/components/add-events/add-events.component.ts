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
  /* ---------- Inputs / Outputs ---------- */
  @Input() modalRef!: any; // modal que contiene este componente
  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();

  /* ---------- TemplateRefs ---------- */
  @ViewChild("createSuccessModal") createSuccessModal!: TemplateRef<any>;

  /* ---------- Form state ---------- */
  newEvent: EventModel = {
    name: "",
    startDate: "",
    endDate: "",
    price: 1,
    ticketCount: 1,
    ticketsPerSlot: 1,
    description: "",
    imageUrl: "",
    status: false,
  };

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

  /* ====== Crear evento ====== */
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
    } = this.newEvent;

    if (
      !name.trim() ||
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

    this.eventService.postEventList(this.newEvent).subscribe({
      next: () => {
        this.created.emit(); // notifica al padre
        this.modalRef.close();
        this.openSuccessModal(); // muestra modal de éxito
      },
      error: (err) => {
        console.error("Error al crear evento:", err);
        alert("Error al crear el evento. Intente nuevamente.");
      },
    });
  }

  /* ====== Reset form ====== */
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
    };
    this.uploadedFile = null;
    this.isLoadingImage = false;
    this.showValidation = false;
  }

  /* ====== Modal de éxito ====== */
  private openSuccessModal(): void {
    const successRef = this.modalService.open(this.createSuccessModal, {
      centered: true,
    });

    /* Cuando el usuario cierra el successModal, cerramos también el modal principal
       y reseteamos el formulario. */
    successRef.result.finally(() => {
      this.resetForm();
      this.modalRef.close(); // cierra el modal que contenía AddEventComponent
      this.close.emit(); // evento opcional por si el padre quiere saber
    });
  }

  /* ====== Subir imagen ====== */
  async onFileSelected(event: any): Promise<void> {
    const file: File = event.target.files[0];
    if (!file) return;

    this.isLoadingImage = true;
    try {
      const url = await this.firebaseStorage.uploadImage(file, 'events');
      this.uploadedFile = {
        name: file.name,
        size: file.size,
        type: file.type,
        url,
      };
      this.newEvent.imageUrl = url; // <---- ahora sí guardamos la URL
    } catch (err: any) {
      alert(err.message || "Error al subir imagen");
    } finally {
      this.isLoadingImage = false;
    }
  }
}
