import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { UserService } from '@core/services/user.service';
import { EventService } from '@core/services/event.service';
import { User } from '@/app/models/user.model';
import { Event } from '@/app/models/event.model';
import {FormsModule} from '@angular/forms';
import {NgForOf} from '@angular/common';
import {ListUsersComponent} from '@views/users/components/list-users/list-users.component';
import {RouterLink} from '@angular/router';

@Component({
  selector: 'app-users',
  templateUrl: './users.component.html',
  imports: [
    FormsModule,
    NgForOf,
    ListUsersComponent,
    RouterLink
  ],
  styleUrls: ['./users.component.scss']
})
export class UsersComponent implements OnInit {
  users: User[] = [];
  events: Event[] = [];
  selectedEventCode: string = '';

  @ViewChild('modalAdd', { static: false }) modalAdd!: TemplateRef<any>;

  constructor(
    private userService: UserService,
    private eventService: EventService
  ) {}

  ngOnInit(): void {
    this.loadEvents();
  }

  loadEvents(): void {
    this.eventService.getEventList().subscribe({
      next: (data: Event[]) => {
        this.events = data;
        if (data.length > 0) {
          this.selectedEventCode = data[0].eventCode!;
          this.loadUsersByEventCode(this.selectedEventCode);
        }
      },
      error: err => console.error('Error al cargar eventos:', err)
    });
  }

  loadUsersByEventCode(code: string): void {
    this.userService.getUsersByEventCode(code).subscribe({
      next: (data: User[]) => {
        this.users = data;
      },
      error: err => console.error('Error al cargar usuarios:', err)
    });
  }

  onEventChange(code: string): void {
    this.selectedEventCode = code;
    this.loadUsersByEventCode(code);
  }

  openModal(modalRef: TemplateRef<any>): void {
    // Abre el modal para agregar usuario
  }

  onToggleUserStatus(user: User): void {
    this.userService.updateUser(user.id!, { status: user.status }).subscribe({
      next: () => {
        console.log(`Estado actualizado para usuario ${user.id}`);
        // Opcional:
        // this.loadUsersByEvent();
      },
      error: err => {
        alert('Error al actualizar el estado del usuario.');
        console.error(err);
      }
    });
  }
}
