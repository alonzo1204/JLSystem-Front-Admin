// list-users.component.ts

import {
  Component,
  EventEmitter,
  Input,
  Output,
} from "@angular/core";

import { User } from "@/app/models/user.model";
import { NgForOf, NgIf } from "@angular/common";

@Component({
  selector: "app-list-users",
  standalone: true,
  imports: [
    NgForOf,
    NgIf,
  ],
  templateUrl: "./list-users.component.html",
})
export class ListUsersComponent {

  /* =====================================================
     INPUTS
  ===================================================== */

  @Input() displayedUsers: User[] = [];

  @Input() users: User[] = [];

  @Input() busyIds: Set<number> = new Set<number>();

  @Input() qrEnabled = false;


  /* =====================================================
     OUTPUTS
  ===================================================== */

  @Output() viewQr = new EventEmitter<User>();

  @Output() edit = new EventEmitter<User>();

  @Output() remove = new EventEmitter<number>();

  @Output() toggleStatus = new EventEmitter<User>();

  @Output() openPhoto = new EventEmitter<string>();


  /* =====================================================
     CAMBIAR VALIDACIÓN DEL PAGO
  ===================================================== */

  onToggleStatus(user: User): void {

    const updatedUser = {
      ...user,
      status: !user.status,
    };

    this.toggleStatus.emit(updatedUser);
  }


  /* =====================================================
     ESTADÍSTICAS
  ===================================================== */

  /**
   * Total de usuarios del evento
   */
  get totalUsuarios(): number {
    return this.displayedUsers.length;
  }


  get totalTicketsComprados(): number {
    return this.displayedUsers.reduce(
      (total, user) =>
        total + Number(user.ticketsBought ?? 0),
      0
    );
  }


  get totalTicketsValidados(): number {
    return this.displayedUsers.reduce(
      (total, user) => {

        if (!user.status) {
          return total;
        }

        return total + Number(user.ticketsBought ?? 0);
      },
      0
    );
  }


  get totalTicketsNoValidados(): number {
    return this.displayedUsers.reduce(
      (total, user) => {

        if (user.status) {
          return total;
        }

        return total + Number(user.ticketsBought ?? 0);
      },
      0
    );
  }


  get totalUsuariosValidados(): number {
    return this.displayedUsers.filter(
      user => user.status
    ).length;
  }


  get totalUsuariosNoValidados(): number {
    return this.displayedUsers.filter(
      user => !user.status
    ).length;
  }


  get totalesCorrectos(): boolean {
    return (
      this.totalTicketsComprados ===
      this.totalTicketsValidados +
      this.totalTicketsNoValidados
    );
  }

}