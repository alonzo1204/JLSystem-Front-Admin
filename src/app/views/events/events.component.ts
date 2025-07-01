import {Component, OnInit, TemplateRef, ViewChild} from '@angular/core';
import { EventService } from '@core/services/event.service';
import { Event } from '@/app/models/event.model';
import {NgIf} from '@angular/common';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {ListEventsComponent} from '@views/events/components/list-events/list-events.component';
import {UploadService} from '@core/services/upload.Service';
import {UploadedFile} from '@components/file-uploader.component';
import {EditEventComponent} from '@views/events/components/edit-events/edit-events.component';
import {AddEventComponent} from '@views/events/components/add-events/add-events.component';

@Component({
  selector: 'app-events',
  templateUrl: './events.component.html',
  imports: [
    NgIf,
    ListEventsComponent,
    EditEventComponent,
    AddEventComponent
  ],
  styleUrls: ['./events.component.scss']
})
export class EventsComponent implements OnInit {
  events: Event[] = [];
  eventToDeleteId: number | null = null;
  errorMessage: string = '';
  modalData: any = {};
  uploadedFile: { name: string; size: number; type: string; url: string } | null = null;
  uploadImageUrl: string = '';
  isLoadingImage: boolean = false;
  selectedEvent!: Event;
  fileUploaderVisible: boolean = true;
  modalRef: any;

  @ViewChild('modalAdd', { static: false }) modalAdd!: TemplateRef<any>;
  @ViewChild('deleteModal', { static: false }) deleteModal!: TemplateRef<any>;
  @ViewChild('photoModal', { static: false }) photoModal!: TemplateRef<any>;
  @ViewChild('descriptionModal', { static: false }) descriptionModal!: TemplateRef<any>;
  @ViewChild('editModal', { static: false }) editModal!: TemplateRef<any>;

  constructor(private eventService: EventService, private modalService: NgbModal, private uploadService: UploadService) {}

  ngOnInit(): void {
    this.loadEvents();
  }

  openDeleteModal = (id: number): void => {
    this.eventToDeleteId = id;
    this.errorMessage = '';
    this.modalService.open(this.deleteModal, { centered: true });
  };

  confirmDeleteEvent(modalRef: any): void {
    if (!this.eventToDeleteId) return;

    this.eventService.deleteEvent(this.eventToDeleteId).subscribe({
      next: () => {
        modalRef.close();
        this.loadEvents(); // Refrescar lista
      },
      error: (err) => {
        this.errorMessage = 'Error al eliminar el evento. Intenta nuevamente.';
        console.error('Error al eliminar evento:', err);
      }
    });
  }


  openModal(modalRef: TemplateRef<any>): void {
    this.modalService.open(modalRef, { centered: true, windowClass: 'custom-small-modal' });
  }

  openPhotoModal(imgUrl: string): void {
    this.modalData.imgUrl = imgUrl;
    this.modalService.open(this.photoModal, { centered: true });
  }

  openDescriptionModal(description: string): void {
    this.modalData.description = description;
    this.modalService.open(this.descriptionModal, { centered: true });
  }

  loadEvents(): void {
    this.eventService.getEventList().subscribe({
      next: (data) => {
        this.events = data;
      },
      error: (err) => {
        console.error('Error al cargar eventos:', err);
      }
    });
  }
  openEditModal(event: Event): void {
    this.selectedEvent = { ...event };
    this.uploadedFile = event.imageUrl
      ? {
        name: '',
        size: 0,
        type: 'image',
        url: event.imageUrl
      }
      : null;

    this.uploadImageUrl = event.imageUrl || '';
    this.modalRef = this.modalService.open(this.editModal, { centered: true,   windowClass: 'custom-small-modal' });

  }

  onEventUpdated(): void {
    this.loadEvents(); // recarga tabla
  }

  onFileUploadSuccess(event: UploadedFile) {
    if (!event || !event.file) {
      alert("No se encontró un archivo válido para subir.");
      return;
    }

    this.fileUploaderVisible = false;
    setTimeout(() => {
      this.fileUploaderVisible = true;
    }, 10);

    this.uploadedFile = {
      name: event.file.name,
      size: event.file.size,
      type: event.file.type,
      url: ''
    };

    this.uploadService.uploadFile(event.file).subscribe({
      next: (response) => {
        if (response.success && response.imageUrl) {
          this.uploadImageUrl = response.imageUrl;
          this.uploadedFile!.url = response.imageUrl;
        } else {
          alert("Error al subir la imagen. La respuesta del servidor no contiene URL.");
        }
      },
      error: (error) => {
        console.error("Error en la subida:", error);
        alert("Error al subir la imagen. Inténtelo nuevamente.");
      }
    });
  }

  onEventCreated(): void {
    this.loadEvents();
  }
}
