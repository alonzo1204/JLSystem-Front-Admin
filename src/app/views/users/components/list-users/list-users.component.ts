// list-users.component.ts

import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
} from "@angular/core";

import { User } from "@/app/models/user.model";
import { NgIf } from "@angular/common";
import { MasterDetailComponent } from "@/app/shared/master-detail/master-detail.component";

@Component({
  selector: "app-list-users",
  standalone: true,
  imports: [NgIf, MasterDetailComponent],
  templateUrl: "./list-users.component.html",
})
export class ListUsersComponent implements OnChanges {

  /** Compra que se está guardando; el padre entrega una lista nueva al terminar */
  savingId: number | null = null;

  ngOnChanges(): void {
    this.savingId = null;
  }

  isPartial(user: User): boolean {
    return !!user.amountPaid && !!user.partialAmountPaid;
  }

  rowState(user: User): { text: string; css: string } {
    if (!user.isSubscriptionBonus) {
      if (!user.paymentImage) return { text: "Sin comprobante", css: "is-bad" };
      if (this.isPartial(user)) return { text: "Pago parcial", css: "is-warn" };
    }
    return user.status
      ? { text: "Validado", css: "is-ok" }
      : { text: "Por validar", css: "is-warn" };
  }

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
     VALIDACIÓN PAGO
  ===================================================== */

  /** El bonus llega como otra fila que apunta a su compra original. */
  hasBonus(user: User): boolean {
    return this.displayedUsers.some(
      (other) => other.subscriptionBonusOfUserId === user.id
    );
  }

  onToggleStatus(user: User): void {

    this.savingId = user.id!;

    const updatedUser = {
      ...user,
      status: !user.status,
    };

    this.toggleStatus.emit(updatedUser);
  }


  /* =====================================================
   SUSCRIPCIÓN
===================================================== */

  getSubscription(user: User) {
    return user.subscriptionSnapshot ?? null;
  }


  hasSubscription(user: User): boolean {
    return !!user.subscriptionSnapshot?.id;
  }


  getPlanName(user: User): string {

    const subscription =
      this.getSubscription(user);

    if (!subscription) {
      return "No";
    }

    return (
      subscription.planName ||
      subscription.planCode ||
      "Suscripción"
    );
  }


  getDuplicationLimit(user: User): number {

    return Number(
      user.subscriptionSnapshot
        ?.duplicationLimit ?? 0
    );
  }


  getDuplicationUsed(user: User): number {

    return Number(
      user.subscriptionSnapshot
        ?.duplicationUsed ?? 0
    );
  }


  getDuplicationRemaining(user: User): number {

    const subscription =
      this.getSubscription(user);

    if (!subscription) {
      return 0;
    }

    if (
      subscription.duplicationRemaining !== undefined &&
      subscription.duplicationRemaining !== null
    ) {

      return Math.max(
        0,
        Number(
          subscription.duplicationRemaining
        )
      );
    }

    const limit =
      this.getDuplicationLimit(user);

    const used =
      this.getDuplicationUsed(user);

    return Math.max(
      0,
      limit - used
    );
  }


  usedInCurrentEvent(user: User): boolean {

    return Boolean(
      user.subscriptionSnapshot
        ?.usedInCurrentEvent
    );
  }


  canDuplicate(user: User): boolean {

    const subscription =
      this.getSubscription(user);

    if (!subscription) {
      return false;
    }

    if (
      subscription.canDuplicate !== undefined &&
      subscription.canDuplicate !== null
    ) {

      return Boolean(
        subscription.canDuplicate
      );
    }

    return (
      this.usedInCurrentEvent(user) ||
      this.getDuplicationRemaining(user) > 0
    );
  }


  getDuplicationStatus(user: User): string {

    if (!this.hasSubscription(user)) {
      return "Sin plan";
    }

    if (this.usedInCurrentEvent(user)) {
      return "Usada en este evento";
    }

    if (
      this.getDuplicationRemaining(user) <= 0
    ) {
      return "Agotada";
    }

    return "Disponible";
  }



  /* =====================================================
     ESTADÍSTICAS
  ===================================================== */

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

        return total +
          Number(user.ticketsBought ?? 0);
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

        return total +
          Number(user.ticketsBought ?? 0);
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