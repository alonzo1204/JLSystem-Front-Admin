import { Injectable, inject, signal } from "@angular/core";
import { EMPTY, switchMap } from "rxjs";
import { EventService } from "@core/services/event.service";
import { UserService } from "@core/services/user.service";

/** Pagos por validar del primer evento de la lista, para el aviso del menú. */
@Injectable({ providedIn: "root" })
export class PendingPaymentsService {
  private readonly events = inject(EventService);
  private readonly users = inject(UserService);

  readonly count = signal(0);
  private eventCode: string | null = null;

  load(): void {
    this.events
      .getEventList()
      .pipe(
        switchMap((events) => {
          this.eventCode = events[0]?.eventCode ?? null;
          return this.eventCode
            ? this.users.getUsersByEventCode(this.eventCode)
            : EMPTY;
        })
      )
      .subscribe({
        next: (users) =>
          this.count.set(users.filter((user) => user.status === false).length),
        // El aviso es opcional: sin datos no se muestra
        error: () => this.count.set(0),
      });
  }

  /** La pantalla de validación ya tiene el dato fresco */
  update(eventCode: string, count: number): void {
    if (eventCode === this.eventCode) this.count.set(count);
  }
}
