import {
  Component,
  Input,
  OnInit,
  TemplateRef,
  ViewChild,
  Output,
  EventEmitter,
  SimpleChanges,
  OnChanges
} from '@angular/core';
import { User } from '@/app/models/user.model';
import { Event } from '@/app/models/event.model';
import { apiErrorMessage } from '@core/helper/api-error';
import { UserService } from '@core/services/user.service';
import {NgbActiveModal, NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {FormsModule} from '@angular/forms';
import {NgForOf, NgIf} from '@angular/common';

@Component({
  selector: 'app-edit-user',
  imports: [
    FormsModule,
    NgIf,
    NgForOf
  ],
  templateUrl: './edit-users.component.html'
})
export class EditUserComponent implements OnChanges {
  @Input() userData!: User;
  @Input() events: Event[] = [];

  @Output() updated = new EventEmitter<void>();

  @ViewChild('updateSuccessModal') updateSuccessModal!: TemplateRef<any>;

  user: User = {} as User;
  showValidation = false;

  constructor(private userService: UserService, private modalService: NgbModal,  public activeModal: NgbActiveModal) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['userData'] && this.userData) {
      this.user = { ...this.userData };
      this.user.eventId = Number(this.user.eventId);
    }
  }

  submit(): void {
    this.showValidation = true;

    const { firstName, lastName, dni, phone, location, amountPaid, partialAmountPaid, eventId } = this.user;

    if (
      !firstName?.trim() ||
      !lastName?.trim() ||
      !dni?.trim() ||
      !phone?.trim() ||
      !location?.trim() ||
      !eventId ||
      amountPaid == null || amountPaid < 0 ||
      (partialAmountPaid != null && partialAmountPaid < 0)
    ) {
      return;
    }

    this.userService.updateUser(this.user.id!, this.user).subscribe({
      next: () => {
        this.updated.emit();
        this.activeModal.close();
        this.modalService.open(this.updateSuccessModal, { centered: true });
      },
      error: err => {
        console.error('Error al actualizar usuario:', err);
        alert(apiErrorMessage(err, 'Error al actualizar el usuario. Intente nuevamente.'));
      }
    });
  }
}
