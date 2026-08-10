import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  TemplateRef,
  ViewChild
} from '@angular/core';
import { User } from '@/app/models/user.model';
import { Event } from '@/app/models/event.model';
import { UserService } from '@core/services/user.service';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { FormsModule } from '@angular/forms';
import { NgIf, NgForOf } from '@angular/common';

@Component({
  selector: 'app-add-user',
  standalone: true,
  imports: [FormsModule, NgIf, NgForOf],
  templateUrl: './add-users.component.html'
})
export class AddUserComponent implements OnInit {
  @Input() events: Event[] = [];
  @Input() preselectedEventId!: number;

  @Output() userAdded = new EventEmitter<void>();

  @ViewChild('addSuccessModal') addSuccessModal!: TemplateRef<any>;

  newUser: User = {} as User;
  showValidation = false;

  constructor(
    private userService: UserService,
    private modalService: NgbModal,
    public activeModal: NgbActiveModal
  ) { }

  ngOnInit(): void {
    this.newUser.status = false;
    this.newUser.eventId = this.preselectedEventId;
    this.newUser.email = null as any;
    this.newUser.location = 'Lima - Lima - Lima';
  }

  submit(): void {
    this.showValidation = true;

    const {
      firstName,
      dni,
      email,
      phone,
      amountPaid,
      eventId
    } = this.newUser;

    if (
      !firstName?.trim() ||
      !dni?.trim() ||
      !phone?.trim() ||
      !eventId ||
      amountPaid == null ||
      amountPaid <= 0
    ) {
      return;
    }

    this.newUser.email = this.newUser.email?.trim() || null;
    this.newUser.firstName = this.newUser.firstName?.trim() || "";
    this.newUser.lastName = this.newUser.firstName;
    this.newUser.location = "Lima";
    this.userService.createUser(this.newUser).subscribe({
      next: () => {
        this.userAdded.emit();
        this.activeModal.close();
        this.modalService.open(this.addSuccessModal, { centered: true });
      },
      error: err => {
        console.error('Error al agregar usuario:', err);
        alert('Error al agregar el usuario. Intente nuevamente.');
      }
    });
  }
}
