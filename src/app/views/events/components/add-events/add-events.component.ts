import { Component, EventEmitter, Output, TemplateRef, ViewChild, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { EventService } from '@core/services/event.service';
import { Event as EventModel } from '@/app/models/event.model';
import { FirebaseStorageService } from "@core/services/firebase-storage.service";

@Component({
  selector: 'app-add-event',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './add-events.component.html'
})
export class AddEventComponent {
  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();

  @Input() modalRef: any;

  @ViewChild('createSuccessModal') createSuccessModal!: TemplateRef<any>;

  newEvent: EventModel = {
    name: '',
    startDate: '',
    endDate: '',
    price: 1,
    ticketCount: 1,
    prize: 1,
    description: '',
    imageUrl: ''
  };

  uploadedFile: {
    name: string;
    size: number;
    type: string;
    url: string;
  } | null = null;

  isLoadingImage: boolean = false;
  showValidation: boolean = false;

  constructor(private modalService: NgbModal, private eventService: EventService, private firebaseStorage: FirebaseStorageService) {}


  createEvent(): void {
    this.showValidation = true;

    const {
      name, startDate, endDate, price, ticketCount, prize
    } = this.newEvent;

    if (
      !name?.trim() ||
      !startDate || !endDate || price < 0 || ticketCount < 0 || prize < 0
    ) return;

    if (new Date(startDate) > new Date(endDate)) return;

    const eventToCreate: EventModel = {
      ...this.newEvent,
    };

    this.eventService.postEventList(eventToCreate).subscribe({
      next: () => {
        this.created.emit();
        this.resetForm();
        this.openSuccessModal();
      },
      error: (err) => {
        console.error('Error al crear evento:', err);
        alert('Error al crear el evento. Intente nuevamente.');
      }
    });
  }

  resetForm(): void {
    this.newEvent = {
      name: '',
      startDate: '',
      endDate: '',
      price: 1,
      ticketCount: 1,
      prize: 1,
      description: '',
      imageUrl: ''
    };

    this.isLoadingImage = false;
    this.showValidation = false;
  }

  openSuccessModal(): void {
    this.modalService.open(this.createSuccessModal, { centered: true });
  }

  async onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (!file) return;

    this.isLoadingImage = true;
    try {
      const url = await this.firebaseStorage.uploadImage(file);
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
