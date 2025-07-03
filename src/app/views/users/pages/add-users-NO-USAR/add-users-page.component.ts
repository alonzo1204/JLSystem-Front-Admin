import {Component, OnInit, TemplateRef, ViewChild} from '@angular/core';
import { User } from '@/app/models/user.model';
import { EventService } from '@core/services/event.service';
import { UserService } from '@core/services/user.service';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {FormsModule} from '@angular/forms';
import {NgIf} from '@angular/common';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-add-users-page',
  templateUrl: './add-users-page.component.html',
  standalone: true,
  imports: [
    RouterLink,
    FormsModule,
    NgIf
  ],
})
export class AddUsersPageComponent implements OnInit {
  user: Partial<User> = {
    firstName: '',
    lastName: '',
    dni: '',
    phone: '',
    location: '',
    amountPaid: 1,
    status: false,
    paymentImage: '',
    eventId: 1
  };

  events: { id: number; name: string }[] = [];
  showValidation = false;

  @ViewChild('createSuccessModal') createSuccessModal!: TemplateRef<any>;

  constructor(
    private eventService: EventService,
    private userService: UserService,
    private modalService: NgbModal,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.eventService.getEventList().subscribe({
      next: (res) => {
        this.events = res;

        // Leer el eventId desde la URL
        this.route.queryParams.subscribe(params => {
          const eventIdFromQuery = +params['eventId'];
          if (eventIdFromQuery) {
            this.user.eventId = eventIdFromQuery;
          } else {
            // fallback si no hay parámetro
            this.user.eventId = this.events[0]?.id || 1;
          }
        });
      },
      error: (err) => console.error('Error al cargar eventos', err)
    });
  }

  submit(): void {
    this.showValidation = true;

    const {
      firstName,
      lastName,
      dni,
      phone,
      location,
      amountPaid,
      eventId,
      paymentImage
    } = this.user;

    if (
      !firstName?.trim() ||
      !lastName?.trim() ||
      !dni?.trim() ||
      !phone?.trim() ||
      !location?.trim() ||
      !paymentImage?.trim() ||
      !eventId ||
      amountPaid === null ||
      amountPaid === undefined ||
      amountPaid <= 0
    ) {
      return;
    }

    this.userService.createUser(this.user).subscribe({
      next: () => {
        this.resetForm();
        this.openSuccessModal();
      },
      error: err => {
        console.error('Error al crear usuario:', err);
        alert('Hubo un error al registrar el usuario.');
      }
    });
  }

  resetForm(): void {
    this.user = {
      firstName: '',
      lastName: '',
      dni: '',
      phone: '',
      location: '',
      amountPaid: 0,
      status: false,
      paymentImage: '',
      eventId: this.events[0]?.id || 1
    };
    this.showValidation = false;
  }

  openSuccessModal(): void {
    this.modalService.open(this.createSuccessModal, { centered: true });
  }
}
