import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges } from "@angular/core";
import { NgIf } from "@angular/common";
import { Subscription, catchError, forkJoin, map, of } from "rxjs";
import { Event } from "@/app/models/event.model";
import { EventService } from "@core/services/event.service";
import { MasterDetailComponent } from "@/app/shared/master-detail/master-detail.component";

/* Extendemos el evento para añadir los stats */
interface EventWithStats extends Event {
  vendidos?: number;
  disponibles?: number;
}

@Component({
  selector: "app-list-events",
  standalone: true,
  imports: [NgIf, MasterDetailComponent],
  templateUrl: "./list-events.component.html",
})
export class ListEventsComponent implements OnChanges, OnDestroy {
  @Input() displayedEvents: Event[] = [];
  @Input() remove!: (id: number) => void;
  @Output() openPhoto = new EventEmitter<string>();
  @Output() edit = new EventEmitter<Event>();

  enrichedEvents: EventWithStats[] = [];
  private stats?: Subscription;

  constructor(private eventService: EventService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["displayedEvents"]) this.loadStats();
  }

  ngOnDestroy(): void {
    this.stats?.unsubscribe();
  }

  /** Muestra la lista al instante y agrega las ventas cuando llegan */
  private loadStats(): void {
    this.stats?.unsubscribe();
    this.enrichedEvents = [...this.displayedEvents];
    if (!this.displayedEvents.length) return;

    this.stats = forkJoin(
      this.displayedEvents.map((event) =>
        this.eventService.getAvailableTickets(event.id!).pipe(
          map((stats) => ({
            ...event,
            vendidos: stats.vendidos,
            disponibles: stats.disponibles,
          })),
          // Un evento sin datos no deja a los demás sin los suyos
          catchError(() => of<EventWithStats>(event))
        )
      )
    ).subscribe((rows) => (this.enrichedEvents = rows));
  }

  soldPercent(event: EventWithStats): number {
    if (!event.ticketCount || !event.vendidos) return 0;
    return Math.min(100, (event.vendidos / event.ticketCount) * 100);
  }

  onToggleStatus(event: Event): void {
    const updatedStatus = !event.status;
    this.eventService.updateEvent(event.id!, { status: updatedStatus }).subscribe({
      next: () => {
        // La fila puede ser una copia con ventas: se actualizan ambas
        for (const row of [...this.enrichedEvents, ...this.displayedEvents]) {
          if (row.id === event.id) row.status = updatedStatus;
        }
      },
      error: () => {
        alert("Error al actualizar el estado del evento.");
      },
    });
  }
}
