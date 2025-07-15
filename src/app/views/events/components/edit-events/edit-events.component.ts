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
  @Input() selectedEvent!: EventModel;
  @Input() isLoadingImage!: boolean;
  @Input() modalRef!: any;

  @Output() close = new EventEmitter<void>();
  @Output() updated = new EventEmitter<void>();

  @ViewChild("updateSuccessModal") updateSuccessModal!: TemplateRef<any>;

  showValidation = false;
  uploadedFile: {
    name: string;
    size: number;
    type: string;
    url: string;
  } | null = null;

  constructor(
    private modalService: NgbModal,
    private eventService: EventService,
    private firebaseStorage: FirebaseStorageService
  ) {}

  updateEvent(): void {
    if (
      !this.selectedEvent.name?.trim() ||
      !this.selectedEvent.startDate ||
      !this.selectedEvent.endDate ||
      this.selectedEvent.price == null ||
      this.selectedEvent.ticketCount == null ||
      this.selectedEvent.ticketsPerSlot == null
    ) {
      this.showValidation = true;
      return;
    }

    const start = new Date(this.selectedEvent.startDate);
    const end = new Date(this.selectedEvent.endDate);

    if (end < start) {
      alert("La fecha de fin no puede ser anterior a la fecha de inicio.");
      return;
    }

    this.showValidation = false;

    const updatedData: Partial<EventModel> = {
      ...this.selectedEvent,
      imageUrl: this.uploadedFile?.url || this.selectedEvent.imageUrl,
    };

    this.eventService
      .updateEvent(this.selectedEvent.id!, updatedData)
      .subscribe({
        next: () => {
          this.updated.emit();

          if (this.modalRef) {
            this.modalRef.close();
          }

          this.openSuccessModal();
        },
        error: (err) => {
          console.error("Error al actualizar evento:", err);
          alert("Error al actualizar el evento. Intente nuevamente.");
        },
      });
  }

  openSuccessModal(): void {
    this.modalService.open(this.updateSuccessModal, { centered: true });
  }

  async onFileSelected(event: any) {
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
    } catch (err: any) {
      alert(err.message || "Error al subir imagen");
    } finally {
      this.isLoadingImage = false;
    }
  }
}
