import { Component, EventEmitter, Input, OnChanges, Output, ViewChild } from "@angular/core";
import { NgIf } from "@angular/common";
import { User } from "@/app/models/user.model";
import { MasterDetailComponent } from "@/app/shared/master-detail/master-detail.component";

@Component({
  selector: "app-list-users",
  standalone: true,
  imports: [NgIf, MasterDetailComponent],
  templateUrl: "./list-users.component.html",
})
export class ListUsersComponent implements OnChanges {
  @Input() users: User[] = [];
  /** Compras cuyo QR se está generando */
  @Input() busyIds: Set<number> = new Set<number>();
  @Output() viewQr = new EventEmitter<User>();
  @Output() edit = new EventEmitter<User>();
  @Output() remove = new EventEmitter<number>();
  @Output() toggleStatus = new EventEmitter<User>();
  @Output() openPhoto = new EventEmitter<string>();

  @ViewChild(MasterDetailComponent) private list?: MasterDetailComponent<User>;

  /** Compra que se está guardando; evita validar dos veces */
  savingId: number | null = null;
  private advanceFrom: number | null = null;

  /** El padre entrega una lista nueva cuando el servidor responde */
  ngOnChanges(): void {
    if (this.savingId === null) return;
    const saved = this.users.find((user) => user.id === this.savingId);
    const advance = this.advanceFrom === this.savingId && saved?.status;
    this.savingId = null;
    this.advanceFrom = null;
    // Solo avanza si quedó validado; si falló, se queda en la misma compra
    if (advance) setTimeout(() => this.list?.next((user) => !user.status));
  }

  isPartial(user: User): boolean {
    return !!user.amountPaid && !!user.partialAmountPaid;
  }

  validate(user: User): void {
    this.advanceFrom = user.id!;
    this.onToggleStatus(user);
  }

  onToggleStatus(user: User): void {
    if (this.savingId !== null) return;
    this.savingId = user.id!;
    this.toggleStatus.emit({ ...user, status: !user.status });
  }
}
