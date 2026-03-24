import {
  Component,
  OnInit,
  ViewEncapsulation,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { EventService } from "@core/services/event.service";
import { RouterLink } from "@angular/router";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { catchError, throwError } from "rxjs";
import { UserService } from "@core/services/user.service";
import { RaffleNumberService } from "@core/services/raffleNumber.service";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";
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
    ReactiveFormsModule,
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
  private readonly EXCLUDED_IDS = new Set<number>([24]);
  searchDocumentType: "DNI" | "CE" | null = null;
  showValidation = false;
  dniForm: FormGroup;
  resultMessage = "";
  codeFound: string | null = null;
  loading = false;

  loadingEvents = false;
  selectedImage: string | null = null;

  constructor(
    private eventService: EventService,
    public fb: FormBuilder,
    private userService: UserService,
    private raffleService: RaffleNumberService,
    private subscriptionService: SubscriptionService,
    private clientService: ClientService
  ) {
    this.dniForm = this.fb.group({
      eventId: ["", Validators.required],
      dni: [{ value: "", disabled: true }, Validators.required],
    });
    
  }
  onSearchDocumentTypeChange(type: "DNI" | "CE") {
    this.searchDocumentType = type;
    this.showValidation = false;
  
    const dniControl = this.dniForm.get("dni");
  
    dniControl?.reset();
    dniControl?.enable();
  }
  

  onSearchDocumentInput(event: Event) {
    const input = event.target as HTMLInputElement;
    let cleanValue = input.value.replace(/[^0-9]/g, "");
  
    if (this.searchDocumentType === "DNI") {
      cleanValue = cleanValue.slice(0, 8);
    }
  
    if (this.searchDocumentType === "CE") {
      cleanValue = cleanValue.slice(0, 12);
    }
  
    this.dniForm.get("dni")?.setValue(cleanValue, { emitEvent: false });
  }
  
  
  isDocumentValid(): boolean {
    const value: string = this.dniForm.get("dni")?.value || "";
  
    if (!this.searchDocumentType) return false;
  
    if (this.searchDocumentType === "DNI") {
      return /^\d{8}$/.test(value);
    }
  
    if (this.searchDocumentType === "CE") {
      return /^\d{8,12}$/.test(value);
    }
  
    return false;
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
              console.log("[AllEvents] total:", this.allEvents.length);
              console.log("[AllEvents] visibles:", this.visibleEvents.length);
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
          console.log("[AllEvents] total:", this.allEvents.length);
          console.log("[AllEvents] visibles:", this.visibleEvents.length);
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

  // ====== DNI Form ======
  onSubmit(): void {
    this.showValidation = true;

    if (this.dniForm.invalid || !this.isDocumentValid()) return;

    this.resultMessage = "";
    this.codeFound = null;
    this.loading = true;

    const { dni, eventId } = this.dniForm.value;

    this.raffleService
      .getTicketsByDni(dni, eventId)
      .pipe(
        catchError((err) => {
          this.loading = false;
          if (err.status === 404) {
            this.resultMessage = "Usuario no registrado en el evento.";
          } else if (err.status === 403) {
            this.resultMessage =
          "Gracias por registrarte, tu pago está siendo validado.";
          } else {
            this.resultMessage = "Ocurrió un error al consultar tus tickets.";
          }
          return throwError(() => err);
        })
      )
      .subscribe((res) => {
        this.loading = false;
        if (res.total === 0) {
          this.resultMessage =
            res.message ||
          "Gracias por registrarte, tu pago está siendo validado.";
          this.codeFound = null;
        } else {
          this.resultMessage = `Tienes ${res.total} ticket(s): ${res.tickets.join(
            ", "
          )}`;
          this.codeFound = res.tickets.join(", ");
        }
      });
  }

  // Modal de imágenes (sin cambios)
  openModal(img: string) {
    this.selectedImage = img;
  }
  closeModal() {
    this.selectedImage = null;
  }
}
