import {
  Component,
  OnInit,
  OnDestroy,
  TemplateRef,
  ViewChild,
  ViewEncapsulation,
  Input,
  Output,
  EventEmitter,
} from "@angular/core";
import { User } from "@/app/models/user.model";
import { EventService } from "@core/services/event.service";
import { UserService } from "@core/services/user.service";
import { RaffleNumberService } from "@core/services/raffleNumber.service";
import { ActivatedRoute } from "@angular/router";
import { catchError, throwError } from "rxjs";
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import { CommonModule, NgIf } from "@angular/common";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { Router } from "@angular/router";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";

@Component({
  selector: "app-register",
  templateUrl: "./register.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    NgIf,
    CommonModule,
    FooterComponent,
    HeaderComponent,
  ],
})
export class RegisterComponent implements OnInit, OnDestroy {
  user: Partial<User> = {
    firstName: "",
    lastName: "",
    dni: "",
    phone: "",
    location: "",
    amountPaid: 0,
    status: false,
    paymentImage: "",
    eventId: 1,
  };

  formState = {
    isAdult: false,
  };
  targetDate = new Date("2025-07-29T00:00:00"); // Fecha de tu sorteo
  intervalId: any;
  eventInfo: any = null;
  days: number = 0;
  hours: number = 0;
  minutes: number = 0;
  seconds: number = 0;
  selectedImage: string | null = null;
  provinciasPeru: string[] = [
    "Lima",
    "Callao",
    "Arequipa",
    "Cusco",
    "La Libertad",
    "Piura",
    "Junín",
    "Lambayeque",
    "Ancash",
    "Puno",
    "Cajamarca",
    "Ica",
    "Loreto",
    "Ucayali",
    "San Martín",
    "Tacna",
    "Tumbes",
    "Apurímac",
    "Ayacucho",
    "Huánuco",
    "Pasco",
    "Madre de Dios",
    "Moquegua",
    "Huancavelica",
  ].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
  events: { id: number; name: string; imageUrl: string }[] = [];
  showValidation = false;
  paymentType: "total" | "parcial" = "total";
  paymentAmount: number = 0;

  ticketCount: number = 1;
  totalCalculatedAmount: number = 0;

  dniForm!: FormGroup;
  resultMessage = "";
  codeFound: string | null = null;
  loadingDni = false;

  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();

  @Input() modalRef: any;
  @ViewChild("createSuccessModal") createSuccessModal!: TemplateRef<any>;
  @ViewChild("partialInput") partialInput!: any;

  constructor(
    private fb: FormBuilder,
    private eventService: EventService,
    private userService: UserService,
    private raffleService: RaffleNumberService,
    private route: ActivatedRoute,
    private firebaseStorage: FirebaseStorageService,
    private router: Router
  ) {}

  isLoadingImage = false;
  uploadedFile: {
    name: string;
    size: number;
    type: string;
    url: string;
  } | null = null;

  updateCountdown() {
    const now = new Date().getTime();
    const distance = this.targetDate.getTime() - now;

    if (distance <= 0) {
      this.days = this.hours = this.minutes = this.seconds = 0;
      clearInterval(this.intervalId);
      return;
    }

    this.days = Math.floor(distance / (1000 * 60 * 60 * 24));
    this.hours = Math.floor(
      (distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
    );
    this.minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    this.seconds = Math.floor((distance % (1000 * 60)) / 1000);
  }

  onSubmitDni(): void {
    if (this.dniForm.invalid) return;

    this.resultMessage = "";
    this.codeFound = null;
    this.loadingDni = true;

    const dni = this.dniForm.value.dni;
    const eventId = this.user.eventId;

    this.raffleService
      .getTicketsByDni(dni, eventId)
      .pipe(
        catchError((err) => {
          this.loadingDni = false;
          if (err.status === 404) {
            this.resultMessage = "Usuario no registrado en este evento.";
          } else {
            this.resultMessage = "Ocurrió un error al consultar el código.";
          }
          return throwError(() => err);
        })
      )
      .subscribe((res) => {
        this.loadingDni = false;

        if (res.total === 0) {
          this.resultMessage =
            res.message ||
            "Gracias por registrarte, tu pago está siendo validado.";
          this.codeFound = null;
        } else {
          this.resultMessage = `Tienes ${
            res.total
          } ticket(s): ${res.tickets.join(", ")}`;
          this.codeFound = res.tickets.join(", ");
        }
      });
  }

  ngOnInit(): void {
    /* a. Formulario DNI */
    this.dniForm = this.fb.group({
      dni: ["", [Validators.required, Validators.pattern(/^\d{8}$/)]],
    });

    this.eventService.getPublicEventList().subscribe({
      next: (res) => {
        this.events = res;

        this.route.queryParams.subscribe((params) => {
          // Obtener eventId desde query o usar el primero
          const eventIdFromQuery = +params["eventId"];
          const resolvedEventId = eventIdFromQuery || this.events[0]?.id || 1;
          this.user.eventId = resolvedEventId;

          // ✅ Cargar la info del evento específico
          this.loadEventInfo(resolvedEventId);
        });
      },
      error: (err) => console.error("Error al cargar eventos", err),
    });
  }

  private loadEventInfo(eventId: number): void {
    this.eventService.getAvailableTickets(eventId).subscribe({
      next: (info) => {
        this.eventInfo = info;

        // Actualizar la fecha del contador según el evento
        this.targetDate = new Date(`${info.endDate}T00:00:00`);
        this.updateCountdown(); // ejecutar una vez inmediatamente

        // Limpiar intervalo previo si existe
        if (this.intervalId) {
          clearInterval(this.intervalId);
        }

        // Re-iniciar contador
        this.intervalId = setInterval(() => this.updateCountdown(), 1000);

        if (this.paymentType === "total") {
          this.updateTotalAmount();
        }
      },
      error: (err) => {
        console.error("Error al obtener datos del evento:", err);
      },
    });
  }

  submit(): void {
    this.showValidation = true;

    const {
      firstName,
      lastName,
      dni,
      phone,
      location,
      amountPaid,
      eventId,
      paymentImage,
    } = this.user;

    if (
      !firstName?.trim() ||
      !lastName?.trim() ||
      !dni?.trim() ||
      !phone?.trim() ||
      !location?.trim() ||
      !paymentImage?.trim() ||
      !eventId ||
      this.paymentAmount === null ||
      this.paymentAmount === undefined ||
      this.paymentAmount <= 0
    ) {
      return;
    }
    if (this.paymentType === "total") {
      this.user.amountPaid = this.paymentAmount;
      this.user.partialAmountPaid = 0;
    } else {
      this.user.amountPaid = 0;
      this.user.partialAmountPaid = this.paymentAmount;
    }
    this.userService.createUser(this.user).subscribe({
      next: () => {
        this.resetForm();
        this.router.navigate(["/allevents"]);
        const modalElement = document.getElementById("successModal");
        if (modalElement) {
          const bootstrapModal = new (window as any).bootstrap.Modal(
            modalElement
          );
          bootstrapModal.show();
        }
      },
      error: (err) => {
        console.error("Error al crear usuario:", err);
        alert("Hubo un error al registrar el usuario.");
      },
    });
  }

  resetForm(): void {
    this.user = {
      firstName: "",
      lastName: "",
      dni: "",
      phone: "",
      location: "",
      amountPaid: 0,
      partialAmountPaid: 0,
      status: false,
      paymentImage: "",
      eventId: this.events[0]?.id || 1,
    };
    this.paymentType = "parcial";
    this.paymentAmount = 0;
    this.showValidation = false;
    this.uploadedFile = null;
  }

  async onFileSelected(event: any): Promise<void> {
    const file: File = event.target.files[0];
    if (!file) return;
    this.isLoadingImage = true;
    try {
      const dni = this.user.dni?.trim();
      if (!dni) {
        alert("DNI no ingresado. No se puede subir el comprobante.");
        return;
      }
      const folderPath = `users/${dni}`;
      const url = await this.firebaseStorage.uploadImage(file, folderPath);

      this.uploadedFile = {
        name: file.name,
        size: file.size,
        type: file.type,
        url: url,
      };
      this.user.paymentImage = url; // ✅ Establecer en el modelo
    } catch (err: any) {
      console.error("Error al subir imagen:", err);
      alert(err.message || "Error al subir imagen");
    } finally {
      this.isLoadingImage = false;
    }
  }
  ngOnDestroy(): void {
    clearInterval(this.intervalId);
  }

  updateTotalAmount(): void {
    const eventPrice = this.eventInfo?.price || 0;

    let ticketCountInt = Math.floor(Number(this.ticketCount));

    if (Number.isNaN(ticketCountInt) || ticketCountInt < 1) {
      this.totalCalculatedAmount = 0;
      this.paymentAmount = 0;
      return;
    }

    this.ticketCount = ticketCountInt;

    this.totalCalculatedAmount = this.ticketCount * eventPrice;
    this.paymentAmount = this.totalCalculatedAmount;
  }

  onPaymentTypeChange(): void {
    if (this.paymentType === "total") {
      this.updateTotalAmount();
    } else if (this.paymentType === "parcial") {
      const price = this.eventInfo?.price || 0;
      const safePartial = Math.max(price - 1, 1);
      this.paymentAmount = safePartial;
      this.totalCalculatedAmount = price;
    }
  }

  validatePartialAmount(): void {
    const eventPrice = this.eventInfo?.price || 0;

    let enteredAmount = Math.floor(Math.abs(this.paymentAmount || 0));

    if (enteredAmount >= eventPrice) {
      enteredAmount = Math.max(eventPrice - 1, 1);
      this.paymentAmount = enteredAmount;

      if (this.partialInput?.nativeElement) {
        this.partialInput.nativeElement.value = enteredAmount;
      }
    } else {
      this.paymentAmount = enteredAmount;
    }
  }

  incrementTicketCount(): void {
    this.ticketCount++;
    this.updateTotalAmount();
  }

  decrementTicketCount(): void {
    if (this.ticketCount > 1) {
      this.ticketCount--;
      this.updateTotalAmount();
    }
  }
}
