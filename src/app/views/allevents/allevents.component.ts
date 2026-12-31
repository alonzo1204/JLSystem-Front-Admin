import {
  Component,
  OnInit,
  ViewEncapsulation,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { EventService } from "@core/services/event.service";
import { RouterLink } from "@angular/router";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";
import { MyTicketsCtaComponent } from "@/app/shared/my-tickets-cta/my-tickets-cta.component";
import { SubscriptionService } from "@core/services/subscription.service";
import { ClientService } from "@core/services/client.service";

@Component({
  selector: "app-allevents",
  standalone: true,
  templateUrl: "./allevents.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
  imports: [
    CommonModule,
    RouterLink,
    MyTicketsCtaComponent,
    FooterComponent,
    HeaderComponent,
  ],
})
export class AllEventsComponent implements OnInit {
  // Galería (sin cambios)
  images = [
    "assets/img-webp/ganador1.jpeg",
    "assets/img-webp/ganador2.jpeg",
    "assets/img-webp/ganador3.jpeg",
    "assets/img-webp/ganador4.jpeg",
    "assets/img-webp/ganador5.jpeg",
    "assets/img-webp/ganador6.jpeg",
    "assets/img-webp/ganador7.jpeg",
    "assets/img-webp/ganador8.jpeg",
    "assets/img-webp/ganador9.jpeg",
    "assets/img-webp/ganador10.jpeg",
    "assets/img-webp/ganador11.jpeg",
    "assets/img-webp/ganador12.jpeg",
  ];

  // ✅ Ahora guardamos TODO y aparte lo visible
  allEvents: any[] = [];
  visibleEvents: any[] = [];

  // IDs a ocultar SOLO en UI
  private readonly EXCLUDED_IDS = new Set<number>([41]);

  loadingEvents = false;
  selectedImage: string | null = null;

  constructor(
    private eventService: EventService,
    private subscriptionService: SubscriptionService,
    private clientService: ClientService
  ) {
  }
  ngOnInit(): void {
    this.loadingEvents = true;

    this.eventService.getPublicEventList().subscribe({
      next: (events) => {
        // 1) Conservamos TODO
        this.allEvents = Array.isArray(events) ? events : [];

        const client = this.clientService.getCurrentClient();

        if (client) {
          // Si hay cliente logueado → consultamos sub activa
          this.subscriptionService.getActiveByClient(client.id).subscribe({
            next: (sub) => {
              const hasSub = sub?.status === "active";
              // 2) Aplica reglas de acceso (public/subs) y luego ocultamos IDs para la UI
              const accessFiltered = this.applyEventAccessFilter(
                this.allEvents,
                hasSub,
                true
              );
              this.visibleEvents = this.hideExcludedIds(accessFiltered);
              this.loadingEvents = false;

              // (Opcional) logs
            },
            error: () => {
              const accessFiltered = this.applyEventAccessFilter(
                this.allEvents,
                false,
                true
              );
              this.visibleEvents = this.hideExcludedIds(accessFiltered);
              this.loadingEvents = false;
            },
          });
        } else {
          // Usuario no logueado → solo public + subs_and_public
          const accessFiltered = this.applyEventAccessFilter(
            this.allEvents,
            false,
            false
          );
          this.visibleEvents = this.hideExcludedIds(accessFiltered);
          this.loadingEvents = false;

          // (Opcional) logs
        }
      },
      error: (err) => {
        console.error("Error al cargar eventos", err);
        this.loadingEvents = false;
      },
    });
  }

  /** Mantiene reglas de acceso existentes */
  private applyEventAccessFilter(
    events: any[],
    hasSub: boolean,
    hasAccount: boolean
  ) {
    return (events || [])
      .filter((ev) => {
        const type = ev.accessType ?? "public";
        return (
          type === "public" ||
          (type === "subs_and_public" && hasAccount) ||
          (type === "subs_only" && hasSub)
        );
      })
      .sort((a, b) => a.id - b.id);
  }

  /** Oculta SOLO en pantalla los IDs excluidos (sin tocar allEvents) */
  private hideExcludedIds(events: any[]) {
    return (events || []).filter((ev) => !this.EXCLUDED_IDS.has(ev.id));
  }

  // Modal de imágenes (sin cambios)
  openModal(img: string) {
    this.selectedImage = img;
  }
  closeModal() {
    this.selectedImage = null;
  }
}
