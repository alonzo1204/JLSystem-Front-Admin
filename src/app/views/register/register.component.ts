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
import { ActivatedRoute, Router } from "@angular/router";
import { catchError, map, throwError, of, forkJoin } from "rxjs";
import { Location as NgLocation } from "@angular/common";
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import { CommonModule, NgIf } from "@angular/common";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";
import {
  UbigeoService,
  UbigeoOption,
} from "../../core/services/ubigeo.service"; // <-- NUEVO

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
  // ====== Modo multievento ======
  readonly multiEventIds = [8, 9, 10, 11, 12, 13, 14];
  subEvents: Array<{ id: number; name: string; price: number | null }> = [];
  isMultiEventMode = false;
  selectedSubEventId: number | null = null;
  showSuccessModal = false;
  redirectCountdown = 5;

  private redirectTimer: any = null;
  // ====== Modelo de usuario ======
  user: Partial<User> = {
    firstName: "",
    lastName: "",
    dni: "",
    phone: "",
    location: "", // <- aquí guardamos "Departamento - Provincia - Distrito"
    amountPaid: 0,
    status: false,
    paymentImage: "",
    eventId: 1,
  };

  formState = { isAdult: false };

  targetDate = new Date("2025-07-29T00:00:00");
  intervalId: any;
  eventInfo: any = null;

  days = 0;
  hours = 0;
  minutes = 0;
  seconds = 0;

  // ====== Ubigeo (nuevo) ======
  departments: UbigeoOption[] = [];
  provinces: UbigeoOption[] = [];
  districts: UbigeoOption[] = [];

  selectedDeptCode = "";
  selectedProvCode = "";
  selectedDistCode = "";

  // cache de nombres para armar el string "D - P - D"
  private selectedDeptName = "";
  private selectedProvName = "";
  private selectedDistName = "";

  isLoadingImage = false;
  uploadedFile: {
    name: string;
    size: number;
    type: string;
    url: string;
  } | null = null;

  // Lista completa de eventos (no filtrada)
  events: {
    id: number;
    name: string;
    imageUrl: string;
    price?: number;
    description: string;
    endDate?: string;
  }[] = [];

  showValidation = false;
  paymentType: "total" | "parcial" = "total";
  paymentAmount = 0;

  ticketCount = 1;
  totalCalculatedAmount = 0;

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
    private router: Router,
    private locationSvc: NgLocation,
    private ubigeo: UbigeoService // <-- NUEVO
  ) {}

  // ===== Helpers de UI / Evento seleccionado =====
  private getEventById(id: number | null | undefined) {
    if (!id) return undefined;
    return this.events.find((e) => e.id === id);
  }
  get selectedEventName(): string {
    return (
      this.getEventById(this.user.eventId!)?.name ??
      `Evento ${this.user.eventId}`
    );
  }
  get selectedEventImage(): string {
    return (
      this.getEventById(this.user.eventId!)?.imageUrl ??
      "assets/img-webp/placeholder.webp"
    );
  }

  // 👇 Bloquea/desbloquea el scroll del body
  private lockScroll(lock: boolean) {
    try {
      document.body.style.overflow = lock ? "hidden" : "";
      document.documentElement.style.overflow = lock ? "hidden" : "";
    } catch {}
  }

  private updateUrlQuietly(eventId: number) {
    const tree = this.router.createUrlTree([], {
      relativeTo: this.route,
      queryParams: { eventId },
      queryParamsHandling: "merge",
    });
    this.locationSvc.replaceState(tree.toString());
  }

  // ====== Contador ======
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

  // ====== Consulta DNI ======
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
          this.resultMessage =
            err.status === 404
              ? "Usuario no registrado en este evento."
              : "Ocurrió un error al consultar el código.";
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

  private openSuccessModal() {
    this.showSuccessModal = true;
    this.redirectCountdown = 5;
    this.lockScroll(true);
    if (this.redirectTimer) {
      clearInterval(this.redirectTimer);
    }
    this.redirectTimer = setInterval(() => {
      this.redirectCountdown--;
      if (this.redirectCountdown <= 0) {
        this.confirmSuccess(); // cierra y redirige
      }
    }, 1000);
  }

  confirmSuccess() {
    if (this.redirectTimer) {
      clearInterval(this.redirectTimer);
      this.redirectTimer = null;
    }
    this.showSuccessModal = false;
    // 👉 Ajusta la ruta si quieres ir a otro lado
    this.router.navigate(["/allevents"]);
  }

  // ====== INIT ======
  ngOnInit(): void {
    // Form DNI
    this.dniForm = this.fb.group({
      dni: ["", [Validators.required, Validators.pattern(/^\d{8}$/)]],
    });

    // 1) Cargar ubigeo (departamentos primero)
    this.ubigeo.getDepartments().subscribe((deps) => {
      this.departments = deps;
    });

    // 2) Cargar eventos y resolver modo/selección
    this.eventService.getPublicEventList().subscribe({
      next: (res) => {
        this.events = res;

        const byId = new Map(this.events.map((e: any) => [Number(e.id), e]));
        this.setupSubEvents(byId);

        this.route.queryParams.subscribe((params) => {
          const qpId = Number(params["eventId"] ?? params["id"]);
          const firstId = this.events[0]?.id ?? 1;
          let initialId = Number.isFinite(qpId) && qpId > 0 ? qpId : firstId;

          this.isMultiEventMode = this.multiEventIds.includes(initialId);

          if (this.isMultiEventMode) {
            const exists = this.subEvents.some((s) => s.id === initialId);
            const selected = exists ? initialId : this.subEvents[0]?.id ?? 8;
            this.selectSubEvent(selected);
          } else {
            this.selectedSubEventId = null;
            this.user.eventId = initialId;
            this.loadEventInfo(initialId);
          }
        });
      },
      error: (err) => console.error("Error al cargar eventos", err),
    });
  }

  private setupSubEvents(byId: Map<number, any>) {
    const ids = this.multiEventIds.filter((id) => byId.has(id));
    this.subEvents = ids.map((id) => ({
      id,
      name: byId.get(id)?.name ?? `Evento #${id}`,
      price: null,
    }));

    const calls = ids.map((id) =>
      this.eventService.getAvailableTickets(id).pipe(
        map((info: any) => ({ id, price: Number(info?.price) || null })),
        catchError(() => of({ id, price: null }))
      )
    );

    if (calls.length) {
      forkJoin(calls).subscribe((updates) => {
        const priceMap = new Map(updates.map((u) => [u.id, u.price]));
        this.subEvents = this.subEvents.map((se) => ({
          ...se,
          price: priceMap.get(se.id) ?? se.price,
        }));
      });
    }
  }

  // ====== Selección de sub-evento ======
  selectSubEvent(id: number, ev?: Event) {
    ev?.preventDefault();
    ev?.stopPropagation();
    if (!this.multiEventIds.includes(id)) return;
    this.selectedSubEventId = id;
    this.user.eventId = id;
    this.updateUrlQuietly(id);
    this.loadEventInfo(id);
  }

  // ====== Carga info del evento ======
  private loadEventInfo(eventId: number): void {
    this.eventService.getAvailableTickets(eventId).subscribe({
      next: (info) => {
        this.eventInfo = info;
        this.targetDate = new Date(`${info.endDate}T00:00:00`);
        this.updateCountdown();
        if (this.intervalId) clearInterval(this.intervalId);
        this.intervalId = setInterval(() => this.updateCountdown(), 1000);
        if (this.paymentType === "total") this.updateTotalAmount();
      },
      error: (err) => console.error("Error al obtener datos del evento:", err),
    });
  }

  // ====== Ubigeo handlers ======
  onDeptChange(code: string) {
    this.selectedDeptCode = code;
    const dep = this.departments.find((d) => d.code === code);
    this.selectedDeptName = dep?.name ?? "";

    // reset niveles siguientes
    this.provinces = [];
    this.districts = [];
    this.selectedProvCode = "";
    this.selectedDistCode = "";
    this.selectedProvName = "";
    this.selectedDistName = "";

    if (this.selectedDeptName) {
      this.ubigeo
        .getProvincesByDepartment(this.selectedDeptName)
        .subscribe((ps) => {
          this.provinces = ps;
        });
    }
    this.updateLocationString();
  }

  onProvChange(code: string) {
    this.selectedProvCode = code;
    const prov = this.provinces.find((p) => p.code === code);
    this.selectedProvName = prov?.name ?? "";

    // reset distritos
    this.districts = [];
    this.selectedDistCode = "";
    this.selectedDistName = "";

    if (this.selectedDeptName && this.selectedProvName) {
      this.ubigeo
        .getDistricts(this.selectedDeptName, this.selectedProvName)
        .subscribe((ds) => (this.districts = ds));
    }
    this.updateLocationString();
  }

  onDistChange(code: string) {
    this.selectedDistCode = code;
    const dist = this.districts.find((d) => d.code === code);
    this.selectedDistName = dist?.name ?? "";
    this.updateLocationString();
  }

  private updateLocationString() {
    const parts = [
      this.selectedDeptName,
      this.selectedProvName,
      this.selectedDistName,
    ].filter(Boolean);
    this.user.location = parts.join(" - ");
  }

  // ====== Submit ======
  submit(): void {
    this.showValidation = true;

    const { firstName, lastName, dni, phone, location, eventId, paymentImage } =
      this.user;

    if (
      !firstName?.trim() ||
      !lastName?.trim() ||
      !dni?.trim() ||
      !phone?.trim() ||
      !location?.trim() || // <- ahora exige D - P - D
      !paymentImage?.trim() ||
      !eventId ||
      this.paymentAmount == null ||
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
        //this.router.navigate(["/allevents"]);
        const modalElement = document.getElementById("successModal");
        if (modalElement) {
          const bootstrapModal = new (window as any).bootstrap.Modal(
            modalElement
          );
          bootstrapModal.show();
        }
        this.openSuccessModal();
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
      eventId: this.user.eventId,
    };
    // reset ubigeo
    this.selectedDeptCode = this.selectedProvCode = this.selectedDistCode = "";
    this.selectedDeptName = this.selectedProvName = this.selectedDistName = "";
    this.provinces = [];
    this.districts = [];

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
        url,
      };
      this.user.paymentImage = url;
    } catch (err: any) {
      console.error("Error al subir imagen:", err);
      alert(err.message || "Error al subir imagen");
    } finally {
      this.isLoadingImage = false;
    }
  }

  ngOnDestroy(): void {
    clearInterval(this.intervalId);
    if (this.redirectTimer) {
      clearInterval(this.redirectTimer);
    }
    this.lockScroll(false);
  }

  // ====== Monto / tickets ======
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
