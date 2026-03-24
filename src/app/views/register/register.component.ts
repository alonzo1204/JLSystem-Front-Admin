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
  Validators,
  FormsModule,
  ReactiveFormsModule,
} from "@angular/forms";
import { CommonModule, NgIf } from "@angular/common";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";
import {
  UbigeoService,
  UbigeoOption,
} from "../../core/services/ubigeo.service";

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

  /* ======================================================
     MODO MULTIEVENTO
  ====================================================== */
  //colocar id de evento primario y ramas
  readonly multiEventIds = [23,24];
  subEvents: Array<{ id: number; name: string; price: number | null }> = [];
  isMultiEventMode = false;
  selectedSubEventId: number | null = null;

  /* ======================================================
     MODAL ÉXITO
  ====================================================== */
  showSuccessModal = false;
  redirectCountdown = 5;
  private redirectTimer: any = null;

  /* ======================================================
     REGISTRO – DOCUMENTO
  ====================================================== */
  documentType: 'DNI' | 'CE' = 'DNI';

  user: Partial<User> = {
    firstName: "",
    lastName: "",
    dni: "",
    phone: "",
    location: "",
    amountPaid: 0,
    partialAmountPaid: 0,
    status: false,
    paymentImage: "",
    eventId: 1,
  };

  formState = { isAdult: false };
  showValidation = false;

  /* ======================================================
     EVENTO / CONTADOR
  ====================================================== */
  targetDate = new Date("2025-07-29T00:00:00");
  intervalId: any;
  eventInfo: any = null;
  isRegistrationExpired = false;
  days = 0;
  hours = 0;
  minutes = 0;
  seconds = 0;

  /* ======================================================
     UBIGEO
  ====================================================== */
  departments: UbigeoOption[] = [];
  provinces: UbigeoOption[] = [];
  districts: UbigeoOption[] = [];

  selectedDeptCode = "";
  selectedProvCode = "";
  selectedDistCode = "";

  private selectedDeptName = "";
  private selectedProvName = "";
  private selectedDistName = "";

  /* ======================================================
     ARCHIVOS
  ====================================================== */
  isLoadingImage = false;
  uploadedFile: {
    name: string;
    size: number;
    type: string;
    url: string;
  } | null = null;

  /* ======================================================
     EVENTOS
  ====================================================== */
  events: {
    id: number;
    name: string;
    imageUrl: string;
    price?: number;
    description: string;
    endDate?: string;
  }[] = [];

  /* ======================================================
     PAGOS
  ====================================================== */
  paymentType: "total" | "parcial" = "total";
  paymentAmount = 0;
  ticketCount = 1;
  totalCalculatedAmount = 0;

  /* ======================================================
     BÚSQUEDA DNI / CE
  ====================================================== */
  dniForm!: FormGroup;
  searchDocumentType: 'DNI' | 'CE' | null = null;
  loadingDni = false;
  resultMessage = "";
  codeFound: string | null = null;

  /* ======================================================
     OUTPUTS / VIEWCHILD
  ====================================================== */
  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();
  @Input() modalRef: any;

  @ViewChild("createSuccessModal") createSuccessModal!: TemplateRef<any>;
  @ViewChild("partialInput") partialInput!: any;

  /* ======================================================
     CONSTRUCTOR
  ====================================================== */
  constructor(
    private fb: FormBuilder,
    private eventService: EventService,
    private userService: UserService,
    private raffleService: RaffleNumberService,
    private route: ActivatedRoute,
    private firebaseStorage: FirebaseStorageService,
    private router: Router,
    private locationSvc: NgLocation,
    private ubigeo: UbigeoService
  ) {}

  /* ======================================================
     HELPERS EVENTO
  ====================================================== */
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

  /* ======================================================
     DOCUMENTO – LÓGICA REUTILIZABLE
  ====================================================== */
  private sanitizeDocumentValue(
    rawValue: string,
    documentType: 'DNI' | 'CE'
  ): string {
    let value = rawValue.replace(/\D+/g, '');
    const maxLength = documentType === 'DNI' ? 8 : 12;
    return value.slice(0, maxLength);
  }

  onDocumentTypeChange(): void {
    this.user.dni = '';
  }

  onDocumentInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const cleanValue = this.sanitizeDocumentValue(
      input.value,
      this.documentType
    );
    input.value = cleanValue;
    this.user.dni = cleanValue;
  }

  isDocumentValid(): boolean {
    const value = this.user.dni || '';
    return this.documentType === 'DNI'
      ? /^\d{8}$/.test(value)
      : /^\d{8,12}$/.test(value);
  }

  /* ======================================================
     BÚSQUEDA – DOCUMENTO
  ====================================================== */
  onSearchDocumentTypeChange(type: 'DNI' | 'CE'): void {
    this.searchDocumentType = type;

    const ctrl = this.dniForm.get('dni');
    ctrl?.reset();
    ctrl?.enable();

    ctrl?.setValidators([
      Validators.required,
      Validators.pattern(
        type === 'DNI' ? /^\d{8}$/ : /^\d{8,12}$/
      ),
    ]);

    ctrl?.updateValueAndValidity();
  }

  onSearchDocumentInput(event: Event): void {
    if (!this.searchDocumentType) return;

    const input = event.target as HTMLInputElement;
    const cleanValue = this.sanitizeDocumentValue(
      input.value,
      this.searchDocumentType
    );

    input.value = cleanValue;
    this.dniForm.get('dni')?.setValue(cleanValue, { emitEvent: false });
  }

  onSubmitDni(): void {
    if (this.dniForm.invalid || !this.searchDocumentType) return;

    this.loadingDni = true;
    this.resultMessage = "";
    this.codeFound = null;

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
          "Gracias por registrarte, tu pago está siendo validado. La generación de tus Tickets se realizará el día del sorteo.";
          this.codeFound = null;
        } else {
          this.resultMessage = `Tienes ${res.total} ticket(s):`;
          this.codeFound = res.tickets.join(", ");
        }
      });
  }

  /* ======================================================
     SCROLL / URL
  ====================================================== */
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

  /* ======================================================
     CONTADOR
  ====================================================== */
  updateCountdown() {
    const now = new Date().getTime();
    const distance = this.targetDate.getTime() - now;

  if (distance <= 0) {
    this.days = 0;
    this.hours = 0;
    this.minutes = 0;
    this.seconds = 0;

    this.isRegistrationExpired = true; // 🔐 CIERRE DEFINITIVO

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    return;
  }

    this.days = Math.floor(distance / (1000 * 60 * 60 * 24));
    this.hours = Math.floor(
      (distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
    );
    this.minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    this.seconds = Math.floor((distance % (1000 * 60)) / 1000);
  }

  /* ======================================================
     INIT
  ====================================================== */
  ngOnInit(): void {
    this.dniForm = this.fb.group({
      dni: [{ value: '', disabled: true }, Validators.required],
    });

    this.ubigeo.getDepartments().subscribe((deps) => {
      this.departments = deps;
    });

    this.eventService.getPublicEventList().subscribe({
      next: (res) => {
        this.events = res;

        const byId = new Map(this.events.map((e: any) => [Number(e.id), e]));
        this.setupSubEvents(byId);

        this.route.queryParams.subscribe((params) => {
          const qpId = Number(params["eventId"] ?? params["id"]);
          const firstId = this.events[0]?.id ?? 1;
          const initialId = Number.isFinite(qpId) && qpId > 0 ? qpId : firstId;

          this.isMultiEventMode = this.multiEventIds.includes(initialId);

          if (this.isMultiEventMode) {
            const exists = this.subEvents.some((s) => s.id === initialId);
            const selected = exists ? initialId : this.subEvents[0]?.id ?? 18;
            this.selectSubEvent(selected);
          } else {
            this.selectedSubEventId = null;
            this.user.eventId = initialId;
            this.loadEventInfo(initialId);
          }
        });
      },
    });
  }

  /* ======================================================
     SUBEVENTOS
  ====================================================== */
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

  selectSubEvent(id: number, ev?: Event) {
    ev?.preventDefault();
    ev?.stopPropagation();
    if (!this.multiEventIds.includes(id)) return;

    this.selectedSubEventId = id;
    this.user.eventId = id;
    this.updateUrlQuietly(id);
    this.loadEventInfo(id);
  }

  private loadEventInfo(eventId: number): void {
    this.eventService.getAvailableTickets(eventId).subscribe({
      next: (info) => {
        this.eventInfo = info;
        this.isRegistrationExpired = false; // 🔄 RESET
        this.targetDate = new Date(`${info.endDate}T00:00:00`);
        if (this.targetDate.getTime() <= Date.now()) {
          this.isRegistrationExpired = true;
          this.days = this.hours = this.minutes = this.seconds = 0;
          return;
        }
        this.updateCountdown();

        if (this.intervalId) clearInterval(this.intervalId);
        this.intervalId = setInterval(() => this.updateCountdown(), 1000);

        if (this.paymentType === "total") this.updateTotalAmount();
      },
    });
  }

  /* ======================================================
     UBIGEO HANDLERS
  ====================================================== */
  onDeptChange(code: string) {
    this.selectedDeptCode = code;
    const dep = this.departments.find((d) => d.code === code);
    this.selectedDeptName = dep?.name ?? "";

    this.provinces = [];
    this.districts = [];
    this.selectedProvCode = "";
    this.selectedDistCode = "";
    this.selectedProvName = "";
    this.selectedDistName = "";

    if (this.selectedDeptName) {
      this.ubigeo
        .getProvincesByDepartment(this.selectedDeptName)
        .subscribe((ps) => (this.provinces = ps));
    }

    this.updateLocationString();
  }

  onProvChange(code: string) {
    this.selectedProvCode = code;
    const prov = this.provinces.find((p) => p.code === code);
    this.selectedProvName = prov?.name ?? "";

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

  /* ======================================================
     SUBMIT REGISTRO
  ====================================================== */
  submit(): void {
    if (this.isRegistrationExpired) {
      alert("El registro para este evento ya se encuentra cerrado.");
      return;
    }
    this.showValidation = true;

    const { firstName, lastName, phone, location, eventId, paymentImage } =
      this.user;

    if (
      !firstName?.trim() ||
      !lastName?.trim() ||
      !this.isDocumentValid() ||
      !phone?.trim() ||
      !location?.trim() ||
      !paymentImage?.trim() ||
      !eventId ||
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
        this.openSuccessModal();
      },
      error: () => alert("Hubo un error al registrar el usuario."),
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

    this.selectedDeptCode = "";
    this.selectedProvCode = "";
    this.selectedDistCode = "";
    this.provinces = [];
    this.districts = [];

    this.paymentAmount = 0;
    this.ticketCount = 1;
    this.showValidation = false;
    this.uploadedFile = null;
  }

  /* ======================================================
     IMAGEN
  ====================================================== */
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
      this.user.paymentImage = url;

      this.uploadedFile = {
        name: file.name,
        size: file.size,
        type: file.type,
        url,
      };
    } catch (err: any) {
      alert(err.message || "Error al subir imagen");
    } finally {
      this.isLoadingImage = false;
    }
  }

  /* ======================================================
     MODAL / REDIRECT
  ====================================================== */
  private openSuccessModal() {
    this.showSuccessModal = true;
    this.redirectCountdown = 5;
    this.lockScroll(true);

    if (this.redirectTimer) clearInterval(this.redirectTimer);

    this.redirectTimer = setInterval(() => {
      this.redirectCountdown--;
      if (this.redirectCountdown <= 0) {
        this.confirmSuccess();
      }
    }, 1000);
  }

  confirmSuccess() {
    if (this.redirectTimer) clearInterval(this.redirectTimer);
    this.redirectTimer = null;
    this.showSuccessModal = false;
    this.lockScroll(false);
    this.router.navigate(["/allevents"]);
  }

  /* ======================================================
     DESTROY
  ====================================================== */
  ngOnDestroy(): void {
    clearInterval(this.intervalId);
    if (this.redirectTimer) clearInterval(this.redirectTimer);
    this.lockScroll(false);
  }

  /* ======================================================
     TICKETS / MONTO
  ====================================================== */
  updateTotalAmount(): void {
    const eventPrice = this.eventInfo?.price || 0;
    let count = Math.floor(Number(this.ticketCount));

    if (Number.isNaN(count) || count < 1) {
      this.totalCalculatedAmount = 0;
      this.paymentAmount = 0;
      return;
    }

    this.ticketCount = count;
    this.totalCalculatedAmount = count * eventPrice;
    this.paymentAmount = this.totalCalculatedAmount;
  }

  onPaymentTypeChange(): void {
    if (this.paymentType === "total") {
      this.updateTotalAmount();
    } else {
      const price = this.eventInfo?.price || 0;
      this.paymentAmount = Math.max(price - 1, 1);
      this.totalCalculatedAmount = price;
    }
  }

  validatePartialAmount(): void {
    const eventPrice = this.eventInfo?.price || 0;
    let amount = Math.floor(Math.abs(this.paymentAmount || 0));

    if (amount >= eventPrice) {
      amount = Math.max(eventPrice - 1, 1);
      this.paymentAmount = amount;
      if (this.partialInput?.nativeElement) {
        this.partialInput.nativeElement.value = amount;
      }
    } else {
      this.paymentAmount = amount;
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
