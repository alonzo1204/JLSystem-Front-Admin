import {
  Component,
  Input,
  Output,
  EventEmitter,
  TemplateRef,
  ViewChild,
  OnChanges,
  SimpleChanges,
} from "@angular/core";
import { CommonModule, NgForOf, NgIf } from "@angular/common";
import { forkJoin, map } from "rxjs";

import { Event } from "@/app/models/event.model";
import { EventService } from "@core/services/event.service";

/* Extendemos el evento para añadir los stats */
interface EventWithStats extends Event {
  vendidos?: number;
  disponibles?: number;
}

@Component({
  selector: "app-list-events",
  standalone: true,
  imports: [CommonModule, NgForOf, NgIf],
  templateUrl: "./list-events.component.html",
})
export class ListEventsComponent implements OnChanges {
  /* -------- Entradas y salidas -------- */
  @Input() displayedEvents: Event[] = [];
  @Input() remove!: (id: number) => void;

  @Output() openPhoto = new EventEmitter<string>();
  @Output() openDescription = new EventEmitter<string>();
  @Output() edit = new EventEmitter<Event>();

  /* -------- ViewChild para modal de edición (si lo usas) -------- */
  @ViewChild("editModal", { static: true }) editModal!: TemplateRef<any>;

  /* -------- Datos enriquecidos -------- */
  enrichedEvents: EventWithStats[] = [];
  loading = true;

  constructor(private eventService: EventService) {}

  /* Se dispara cada vez que cambia la lista recibida */
  ngOnChanges(changes: SimpleChanges): void {
    if (changes["displayedEvents"] && this.displayedEvents.length) {
      this.loadStats();
    }
  }

  /* ------------ Métodos ------------ */
  private loadStats(): void {
    this.loading = true;

    const requests = this.displayedEvents.map((ev) =>
      this.eventService.getAvailableTickets(ev.id!).pipe(
        map((stats) => ({
          ...ev,
          vendidos: stats.vendidos,
          disponibles: stats.disponibles,
        }))
      )
    );

    forkJoin(requests).subscribe({
      next: (rows) => {
        this.enrichedEvents = rows;
        this.loading = false;
      },
      error: (err) => {
        console.error("Error al obtener stats:", err);
        /* Fallback: mostramos la lista sin stats */
        this.enrichedEvents = [...this.displayedEvents];
        this.loading = false;
      },
    });
  }

  showDescription(desc: string) {
    this.openDescription.emit(desc);
  }

  onToggleStatus(event: Event): void {
    const updatedStatus = !event.status;

    this.eventService
      .updateEvent(event.id!, { status: updatedStatus })
      .subscribe({
        next: () => {
          event.status = updatedStatus; // Actualizamos visualmente
        },
        error: () => {
          alert("Error al actualizar el estado del evento.");
        },
      });
  }
}
