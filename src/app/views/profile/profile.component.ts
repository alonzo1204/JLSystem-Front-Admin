import {
  Component,
  OnInit,
  OnDestroy,
  ViewEncapsulation,
  inject,
  signal,
  HostListener,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
  AbstractControl,
  ValidationErrors,
} from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { of, firstValueFrom } from "rxjs";
import { map, catchError, finalize } from "rxjs/operators";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";

import { ClientService } from "@/app/core/services/client.service";
import { HeaderComponent } from "@/app/shared/header/header.component";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import type { Client } from "@/app/models/client.model";
import { SubscriptionService } from "@/app/core/services/subscription.service";
import { VehicleSubmissionService } from "@/app/core/services/vehicle-submission.service";
import { MyVehiclesComponent } from "./my-vehicles/my-vehicles.component";
import type { Subscription } from "@/app/models/subscription.model";

import {
  EntryPassService,
  EntryPass,
  MyRaffleEvent,
} from "../../core/services/entry-pass.service";

type Tab = "perfil" | "suscripcion" | "recibos" | "qrs" | "tickets" | "motos";
type Gender = "M" | "F" | "Otro";
type EntryPassVM = EntryPass & { _open?: boolean };

interface PurchaseEvent {
  id?: number;
  name?: string | null;
  eventCode?: string | null;
  imageUrl?: string | null;
  price?: number;
  ticketsPerSlot?: number | null;
  status?: boolean;
  startDate?: string | null;
  endDate?: string | null;
}

interface PurchaseRow {
  id: number;
  code?: string;
  firstName?: string;
  lastName?: string;
  dni?: string;
  phone?: string | null;
  location?: string | null;
  ticketsPerSlot?: number | null;
  ticketsBought: number;
  amountPaid: number;
  partialAmountPaid: number | null;
  hasPaid: boolean;
  status: boolean;
  paymentImage?: string | null;
  createdAt?: string | null;
  event: PurchaseEvent;
  _open: boolean;
}

@Component({
  selector: "app-profile",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    HeaderComponent,
    FooterComponent,
    MyVehiclesComponent,
  ],
  templateUrl: "./profile.component.html",
  styleUrls: ["../../../styles-landing.scss", "./profile.component.scss"],
  encapsulation: ViewEncapsulation.None,
})
export class ProfileComponent implements OnInit, OnDestroy {
  // DI
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private clientService = inject(ClientService);
  private router = inject(Router);
  private subscriptionService = inject(SubscriptionService);
  private entryPass = inject(EntryPassService);
  private sanitizer = inject(DomSanitizer);
  private submissions = inject(VehicleSubmissionService);

  /** Respuestas del administrador que el cliente aún no vio */
  readonly vehicleNews = this.submissions.news;

  readonly tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "perfil", label: "Mis datos", icon: "fa-user" },
    { id: "suscripcion", label: "Suscripción", icon: "fa-crown" },
    { id: "recibos", label: "Compras", icon: "fa-shopping-bag" },
    { id: "qrs", label: "Entradas", icon: "fa-qrcode" },
    { id: "tickets", label: "Tickets", icon: "fa-ticket-alt" },
    { id: "motos", label: "Mis motos", icon: "fa-motorcycle" },
  ];
  activeTab = signal<Tab>("perfil");
  copiedCode = signal<string | null>(null);

  // State base
  loading = signal<boolean>(true);
  saving = signal<boolean>(false);
  changing = signal<boolean>(false);
  deleting = signal<boolean>(false);
  loadingParts = signal<boolean>(false);
  profileError = signal<string | null>(null);
  saved = signal<boolean>(false);
  saveError = signal<string | null>(null);

  // Password feedback
  pwdSaved = signal<boolean>(false);
  pwdError = signal<string | null>(null);

  // Desactivación
  showDeactivateModal = signal<boolean>(false);
  deactivating = signal<boolean>(false);
  deactivateError = signal<string | null>(null);
  deactivateDone = signal<boolean>(false);
  redirecting = signal<boolean>(false);
  countdown = signal<number>(3);
  private redirectTimer: ReturnType<typeof setInterval> | null = null;

  deactivateForm!: FormGroup;
  clientId!: number;
  profile!: Client;

  form!: FormGroup;
  pwdForm!: FormGroup;

  // Compras
  parts: PurchaseRow[] = [];
  partsError: string | null = null;

  // Suscripción
  subLoading = signal<boolean>(false);
  subError = signal<string | null>(null);
  activeSub = signal<Subscription | null>(null);

  // Modal imagen simple
  showImgModal = signal<boolean>(false);
  imgModalUrl = signal<string | null>(null);
  imgModalAlt = signal<string | null>(null);

  // Cancelación sub
  showCancelSubModal = signal<boolean>(false);
  cancelSubLoading = signal<boolean>(false);
  cancelSubError = signal<string | null>(null);
  cancelSubForm!: FormGroup;

  //QR
  qrLoading = signal<boolean>(false);
  qrError = signal<string | null>(null);

  // Mis tickets
  ticketLoading = signal<boolean>(false);
  ticketError = signal<string | null>(null);
  myTickets = signal<EntryPassVM[]>([]);
  myQrs = signal<EntryPassVM[]>([]);
  myRaffleTickets = signal<MyRaffleEvent[]>([]);
  // ====== Previa PDF inline (por ticket) ======
  previewUrl: Record<string, SafeResourceUrl> = {}; // para <iframe [src]>
  previewBlobUrl: Record<string, string> = {};      // URL cruda para revocar
  previewLoading: Record<string, boolean> = {};
  previewError: Record<string, string | null> = {};

  private readonly PW_POLICY = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,}$/;

  // ---------- Ciclo ----------
  ngOnInit(): void {

    const cached = this.readClientData();

    if (cached) {

      this.clientId = cached.id;

      this.profile = {
        id: cached.id,
        firstName: cached.firstName ?? "",
        lastName: cached.lastName ?? "",
        dni: cached.dni ?? "",
        email: cached.email ?? "",
        phone: cached.phone ?? "",
        imageUrl: cached.imageUrl ?? "",
        isVerified: (cached as any).isVerified ?? true,
        gender: (cached as any).gender ?? null,
        address: (cached as any).address ?? "",
        birthday: (cached as any).birthday ?? "",
        notes: (cached as any).notes ?? null,
        createdAt:
          (cached as any).createdAt ??
          new Date().toISOString(),
        updatedAt:
          (cached as any).updatedAt ??
          new Date().toISOString(),
      } as Client;

    } else {

      this.clientId =
        this.resolveClientId() ?? NaN;

    }


    this.buildForms();


    if (this.profile) {
      this.patchFormFromProfile(
        this.profile
      );
    }


    this.loadProfile();

    // Para avisar en el menú. «Mis motos» carga su propia lista
    if (this.route.snapshot.queryParamMap.get("tab") !== "motos") {
      this.submissions.loadMine().subscribe({ error: () => {} });
    }


    this.cancelSubForm =
      this.fb.group({
        reason: [
          "",
          [
            Validators.maxLength(500)
          ]
        ],
      });


    /* ==========================================
       ABRIR PESTAÑA DESDE QUERY PARAM
    ========================================== */

    this.route.queryParamMap.subscribe(
      (params) => {

        const tab = this.tabs.find((t) => t.id === params.get("tab"));
        this.setTab(tab?.id ?? "perfil");
      }
    );

  }

  ngOnDestroy() {
    if (this.redirectTimer) clearInterval(this.redirectTimer);
    // revoca todas las previews creadas
    Object.values(this.previewBlobUrl).forEach((u) => {
      try { URL.revokeObjectURL(u); } catch { }
    });
    this.previewBlobUrl = {};
    this.previewUrl = {};
    this.previewLoading = {};
    this.previewError = {};
  }

  // ---------- Forms ----------
  private buildForms() {
    this.form = this.fb.group({
      firstName: ["", [Validators.required, Validators.minLength(2)]],
      lastNameFather: [""],
      lastNameMother: [""],
      phone: [""],
      birthday: [""],
      gender: [null as Gender | null],
      address: [""],
      imageUrl: [""],
    });

    this.pwdForm = this.fb.group(
      {
        currentPassword: ["", [Validators.required, Validators.minLength(6)]],
        newPassword: ["", [Validators.required, Validators.pattern(this.PW_POLICY)]],
        confirmPassword: ["", [Validators.required]],
      },
      { validators: [this.passwordsMatchValidator()] }
    );

    this.deactivateForm = this.fb.group({
      currentPassword: ["", [Validators.required, Validators.minLength(6)]],
      reason: ["", [Validators.maxLength(200)]],
    });
  }

  private passwordsMatchValidator() {
    return (group: AbstractControl): ValidationErrors | null => {
      const np = group.get("newPassword")?.value ?? "";
      const cp = group.get("confirmPassword")?.value ?? "";
      return np && cp && np !== cp ? { mismatch: true } : null;
    };
  }

  private patchFormFromProfile(p: Client) {
    const { father, mother } = this.splitLastNames(p.lastName);
    this.form.patchValue({
      firstName: p.firstName ?? "",
      lastNameFather: father,
      lastNameMother: mother,
      phone: p.phone ?? "",
      birthday: this.dateOnly(p.birthday),
      gender: (p.gender as Gender | null) ?? null,
      address: p.address ?? "",
      imageUrl: p.imageUrl ?? "",
    });
  }

  // ---------- Load data ----------
  private loadProfile() {
    if (!Number.isFinite(this.clientId) || this.clientId <= 0) {
      this.profileError.set("No se encontró el ID del cliente.");
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.profileError.set(null);

    this.clientService
      .getProfileById(this.clientId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (dto) => {
          this.profile = dto;
          this.patchFormFromProfile(this.profile);
          if (this.profile?.dni) this.loadParticipations(this.profile.dni);
        },
        error: (e) => {
          this.profileError.set(e?.message || "No se pudo cargar el perfil.");
        },
      });
  }

  private loadParticipations(dni: string): void {
    this.loadingParts.set(true);
    this.partsError = null;

    this.clientService
      .getParticipationByDni(dni)
      .pipe(
        map((rows: any[] = []): PurchaseRow[] =>
          rows.map((r: any): PurchaseRow => {
            const ev = r?.event ?? r?.Event ?? {};
            const start = ev.startDate ?? ev.start_at ?? ev.start ?? null;
            const end = ev.endDate ?? ev.end_at ?? ev.end ?? null;

            return {
              id: Number(r.id),
              code: r.code,
              firstName: r.firstName,
              lastName: r.lastName,
              dni: r.dni,
              phone: r.phone ?? null,
              location: r.location ?? null,
              ticketsBought: Number(r.ticketsBought ?? r.tickets ?? 0),
              amountPaid: Number(r.amountPaid ?? r.monto ?? 0),
              partialAmountPaid:
                r.partialAmountPaid != null ? Number(r.partialAmountPaid) : null,
              hasPaid: !!r.hasPaid,
              status: !!r.status,
              paymentImage: r.paymentImage ?? null,
              createdAt: r.createdAt ?? null,
              event: {
                id: ev.id,
                name: ev.name ?? null,
                eventCode: ev.eventCode ?? ev.code ?? null,
                imageUrl: ev.imageUrl ?? ev.poster ?? null,
                price: ev.price != null ? Number(ev.price) : undefined,
                ticketsPerSlot:
                  ev.ticketsPerSlot != null ? Number(ev.ticketsPerSlot) : null,
                status: ev.status != null ? !!ev.status : undefined,
                startDate: start,
                endDate: end,
              },
              _open: false,
            };
          })
        ),
        catchError((err) => {
          this.partsError =
            err?.error?.message || err?.message || "No se pudieron cargar las participaciones";
          return of<PurchaseRow[]>([]);
        }),
        finalize(() => this.loadingParts.set(false))
      )
      .subscribe((rows: PurchaseRow[]) => {
        this.parts = rows;
      });
  }

  // ---------- Getters ----------
  get f() { return this.form.controls; }
  get p() { return this.pwdForm.controls; }

  // ---------- Actions ----------
  onSubmitProfile() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const lastName = this.joinLastNames(
      this.f["lastNameFather"].value,
      this.f["lastNameMother"].value
    );

    const payload: Partial<Client> = {
      firstName: this.f["firstName"].value,
      lastName,
      phone: this.f["phone"].value || null,
      gender: (this.f["gender"].value as Gender | null) || null,
      address: this.f["address"].value || null,
      birthday: this.f["birthday"].value || null,
    };

    this.saveError.set(null);
    this.saved.set(false);
    this.saving.set(true);

    this.clientService.updateProfile(this.clientId, payload).subscribe({
      next: () => {
        this.saved.set(true);
        setTimeout(() => this.saved.set(false), 2500);
        this.loadProfile();
      },
      error: (e) => {
        this.saveError.set(e?.error?.message || "No se pudo actualizar el perfil.");
      },
      complete: () => this.saving.set(false),
    });
  }

  onChangePassword() {
    if (this.pwdForm.invalid) {
      this.pwdForm.markAllAsTouched();
      return;
    }
    if (this.p["newPassword"].value !== this.p["confirmPassword"].value) {
      this.p["confirmPassword"].setErrors({ mismatch: true });
      this.pwdError.set("Las contraseñas nuevas no coinciden.");
      return;
    }

    const body = {
      currentPassword: this.p["currentPassword"].value,
      newPassword: this.p["newPassword"].value,
    };

    this.pwdError.set(null);
    this.pwdSaved.set(false);
    this.changing.set(true);

    this.clientService
      .changePassword(this.clientId, body)
      .pipe(finalize(() => this.changing.set(false)))
      .subscribe({
        next: (res) => {
          // El cambio cierra las sesiones abiertas; esta sigue con el token nuevo
          if (res?.token) localStorage.setItem("token", res.token);
          this.pwdSaved.set(true);
          setTimeout(() => this.pwdSaved.set(false), 2500);
          this.pwdForm.reset();
        },
        error: (e) => {
          const msg = (e?.error?.message || e?.message || "").toLowerCase();
          if (e?.status === 400 || e?.status === 401 || e?.status === 403 ||
            msg.includes("incorrect") || msg.includes("invalid") || msg.includes("actual")) {
            this.p["currentPassword"].setErrors({ invalidCurrent: true });
          }
          this.pwdError.set(this.humanizePwdError(e));
        },
      });
  }

  private humanizePwdError(e: any): string {
    const msg = (e?.error?.message || e?.message || "").toLowerCase();
    if (msg.includes("incorrect") || msg.includes("invalid") || msg.includes("actual")) {
      return "La contraseña actual es incorrecta.";
    }
    return "No se pudo actualizar la contraseña. Inténtalo de nuevo.";
  }

  onDeleteAccount() {
    const ok = confirm("¿Seguro que deseas eliminar tu cuenta? Esta acción es permanente.");
    if (!ok) return;

    this.deleting.set(true);
    this.clientService
      .deleteClient(this.clientId)
      .pipe(finalize(() => this.deleting.set(false)))
      .subscribe({
        next: () => {
          localStorage.clear();
          this.router.navigateByUrl("/login");
        },
        error: (e) => {
          if (e?.status === 403) {
            alert("No tienes permisos para eliminar desde esta ruta (403).");
          } else if (e?.status === 401) {
            alert("Sesión expirada (401). Vuelve a iniciar sesión.");
          } else if (e?.status === 404) {
            alert("Cliente no encontrado (404).");
          } else {
            alert("No se pudo eliminar la cuenta. Inténtalo de nuevo.");
          }
        },
      });
  }

  // ---------- Previa PDF inline ----------
  private async ensureInlinePreview(code: string) {
    if (this.previewUrl[code] || this.previewLoading[code]) return;
    this.previewLoading[code] = true;
    this.previewError[code] = null;

    try {
      // usa el endpoint "me" que agrega auth + identidad en query
      const blob = await firstValueFrom(this.entryPass.getTicketPdfBlob(code));
      const url = URL.createObjectURL(blob);
      this.previewBlobUrl[code] = url;

      // argumentos de visualización (zoom ancho de página)
      const withArgs = `${url}#page=1&view=FitH&zoom=page-width`;
      this.previewUrl[code] = this.sanitizer.bypassSecurityTrustResourceUrl(withArgs);
    } catch (e: any) {
      this.previewError[code] =
        e?.error?.message || e?.message || "No se pudo cargar la vista previa.";
    } finally {
      this.previewLoading[code] = false;
    }
  }

  private closePreview(code: string) {
    const raw = this.previewBlobUrl[code];
    if (raw) {
      try { URL.revokeObjectURL(raw); } catch { }
    }
    delete this.previewBlobUrl[code];
    delete this.previewUrl[code];
    delete this.previewLoading[code];
    delete this.previewError[code];
  }

  // ---------- Modal de desactivación ----------
  openDeactivateModal() {
    this.deactivateError.set(null);
    this.deactivateDone.set(false);
    this.redirecting.set(false);
    this.deactivateForm.reset();
    this.showDeactivateModal.set(true);
    setTimeout(() => document.getElementById("deactPwd")?.focus(), 0);
  }

  closeDeactivateModal() {
    if (this.redirectTimer) {
      clearInterval(this.redirectTimer);
      this.redirectTimer = null;
    }
    this.redirecting.set(false);
    this.deactivateDone.set(false);
    this.deactivating.set(false);
    this.deactivateError.set(null);
    this.showDeactivateModal.set(false);
  }

  onBackdropClick(ev: MouseEvent) {
    if (ev.target === ev.currentTarget) this.closeDeactivateModal();
  }

  @HostListener("document:keydown.escape")
  onEsc() {
    if (this.showDeactivateModal()) this.closeDeactivateModal();
    this.closeCancelSubModal();
    this.closeImageModal();
  }

  confirmDeactivate() {
    if (this.deactivateForm.invalid) {
      this.deactivateForm.markAllAsTouched();
      return;
    }

    const { currentPassword, reason } = this.deactivateForm.value;
    this.deactivateError.set(null);
    this.deactivating.set(true);

    this.clientService
      .deactivateAccount(this.clientId, { currentPassword, reason })
      .subscribe({
        next: () => {
          this.deactivating.set(false);
          this.deactivateDone.set(true);

          this.redirecting.set(true);
          this.countdown.set(3);

          this.redirectTimer = setInterval(() => {
            const n = this.countdown() - 1;
            this.countdown.set(n);
            if (n <= 0) {
              if (this.redirectTimer) {
                clearInterval(this.redirectTimer);
                this.redirectTimer = null;
              }
              localStorage.clear();
              this.router.navigateByUrl("/");
            }
          }, 1000);
        },
        error: (e) => {
          this.deactivating.set(false);
          const msg =
            e?.error?.error ||
            e?.error?.message ||
            e?.message ||
            "No se pudo desactivar la cuenta";
          this.deactivateError.set(msg);
          if (msg.toLowerCase().includes("contraseña")) {
            this.deactivateForm.get("currentPassword")?.setErrors({ invalidCurrent: true });
          }
        },
      });
  }

  // ---------- Helpers ----------
  private splitLastNames(full?: string): { father: string; mother: string } {
    if (!full) return { father: "", mother: "" };
    const parts = full.trim().split(/\s+/);
    const father = parts.shift() ?? "";
    const mother = parts.join(" ");
    return { father, mother };
  }

  private joinLastNames(father: string, mother: string): string {
    return [father || "", mother || ""].filter(Boolean).join(" ").trim();
  }

  private dateOnly(iso?: string | null): string {
    if (!iso) return "";
    return iso.includes("T") ? iso.split("T")[0] : iso;
  }

  private resolveClientId(): number | null {
    const routeId = Number(this.route.snapshot.paramMap.get("id") ?? "");
    if (Number.isFinite(routeId) && routeId > 0) return routeId;

    const loose = Number(localStorage.getItem("clientId") ?? NaN);
    if (Number.isFinite(loose) && loose > 0) return loose;

    const raw = localStorage.getItem("clientData");
    if (raw) {
      try {
        const obj = JSON.parse(raw);
        const n = Number(obj?.id);
        if (Number.isFinite(n) && n > 0) return n;
      } catch { }
    }
    return null;
  }

  // Avatar
  defaultAvatar = "assets/img-webp/profile.webp";
  private readonly imgExt = /\.(png|jpe?g|webp|gif|avif)$/i;

  get avatarUrl(): string {
    const raw = (this.profile?.imageUrl || "").trim();
    if (!raw) return this.defaultAvatar;
    const url = raw.startsWith("http://") ? raw.replace("http://", "https://") : raw;
    return this.imgExt.test(url) ? url : this.defaultAvatar;
  }

  onAvatarError(ev: Event) {
    const img = ev.target as HTMLImageElement;
    if (img && !img.src.includes(this.defaultAvatar)) {
      img.src = this.defaultAvatar;
    }
  }

  onAvatarLoad(ev: Event) {
    const img = ev.target as HTMLImageElement;
    if (img.naturalWidth < 80 || img.naturalHeight < 80) {
      img.src = this.defaultAvatar;
    }
  }

  private readClientData(): (Partial<Client> & { id: number }) | null {
    const raw = localStorage.getItem("clientData");
    if (!raw) return null;
    try {
      const obj = JSON.parse(raw);
      return obj && Number.isFinite(Number(obj.id)) ? obj : null;
    } catch { return null; }
  }

  private loadActiveSubscription(): void {
    if (!Number.isFinite(this.clientId) || this.clientId <= 0) return;

    this.subLoading.set(true);
    this.subError.set(null);

    this.subscriptionService
      .getActiveByClient(this.clientId)
      .pipe(finalize(() => this.subLoading.set(false)))
      .subscribe({
        next: (sub: Subscription) => this.activeSub.set(sub),
        error: (e) => {
          if (e?.status === 404) {
            this.activeSub.set(null);
          } else {
            this.subError.set(e?.error?.message || "No se pudo cargar la suscripción.");
          }
        },
      });
  }

  /** La pestaña vive en la URL: así funcionan los enlaces del header y el botón atrás. */
  goTab(tab: Tab): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { tab } });
  }

  setTab(tab: Tab): void {

    this.activeTab.set(tab);

    if (
      tab === "suscripcion" &&
      !this.subLoading() &&
      this.activeSub() === null
    ) {
      this.loadActiveSubscription();
    }

    if (
      tab === "qrs" &&
      !this.qrLoading()
    ) {
      this.loadMyQrs();
    }

    if (
      tab === "tickets" &&
      !this.ticketLoading()
    ) {
      this.loadMyRaffleTickets();
    }
  }

  // Suscripcion helpers
  private dateDiffInDays(a: Date, b: Date): number {
    const MS = 24 * 60 * 60 * 1000;
    return Math.round((b.getTime() - a.getTime()) / MS);
  }

  daysLeft(): number | null {
    const s = this.activeSub();
    if (!s) return null;
    return this.dateDiffInDays(new Date(), new Date(s.endAt));
  }

  totalDays(): number | null {
    const s = this.activeSub();
    if (!s) return null;
    return this.dateDiffInDays(new Date(s.startAt), new Date(s.endAt));
  }

  remainingDays(): number {
    return Math.max(0, this.daysLeft() ?? 0);
  }

  planInterval(sub: Subscription): string {
    const plan = sub.plan;
    if (plan?.interval === "year") return "año";
    const months = plan?.intervalCount ?? 1;
    return months === 1 ? "mes" : `${months} meses`;
  }

  subStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      active: "Activa",
      pending_validation: "En revisión",
      past_due: "Pago pendiente",
      canceled_grace: "Cancelada, vigente",
      canceled_expired: "Vencida",
    };
    return labels[status] ?? status;
  }

  progressPct(): number {
    const s = this.activeSub();
    if (!s) return 0;
    const total = this.totalDays() || 0;
    if (total <= 0) return 0;
    const elapsed = this.dateDiffInDays(new Date(s.startAt), new Date());
    return Math.max(0, Math.min(100, Math.round((elapsed / total) * 100)));
  }

  openImageModal(url: string, alt: string = "Imagen"): void {
    if (!url) return;
    this.imgModalUrl.set(url);
    this.imgModalAlt.set(alt);
    this.showImgModal.set(true);
    setTimeout(() => {
      document.getElementById("closeImage")?.focus();
    }, 0);
  }

  closeImageModal(): void {
    this.showImgModal.set(false);
    this.imgModalUrl.set(null);
    this.imgModalAlt.set(null);
  }

  goToProfile() {
    this.router.navigateByUrl("/allplans");
  }

  openCancelSubModal() {
    this.cancelSubError.set(null);
    this.cancelSubForm.reset();
    this.showCancelSubModal.set(true);
    setTimeout(() => document.getElementById("cancelReason")?.focus(), 0);
  }

  closeCancelSubModal() {
    if (this.cancelSubLoading()) return;
    this.showCancelSubModal.set(false);
  }

  confirmCancelSub() {
    if (!this.activeSub?.() || this.cancelSubLoading()) return;

    const id = this.activeSub()!.id;
    const reason = (this.cancelSubForm.value?.reason || "").trim();

    this.cancelSubError.set(null);
    this.cancelSubLoading.set(true);

    this.subscriptionService.cancel(id, reason ? { reason } : {}).subscribe({
      next: (res: any) => {
        const updated = res?.subscription ?? null;
        if (updated) {
          this.activeSub.set(updated);
        } else {
          const sub = this.activeSub();
          if (sub) {
            sub.status = "canceled_grace";
            sub.autoRenew = false;
            sub.canceledAt = new Date().toISOString() as any;
            if (reason) {
              sub.notes = `[Cancel ${new Date().toISOString()}] ${reason}${sub.notes ? `\n${sub.notes}` : ""
                }`;
            }
            this.activeSub.set({ ...sub });
          }
        }
        this.cancelSubLoading.set(false);
        this.showCancelSubModal.set(false);
      },
      error: (e) => {
        this.cancelSubLoading.set(false);
        this.cancelSubError.set(e?.error?.message || "No se pudo cancelar la suscripción.");
      },
    });
  }

  // =========================
  // === MIS TICKETS (UI) ===
  // =========================

  onOpenMyTicketsPdf() {
    this.entryPass.openMyTicketsPdf(undefined);
  }

  qrSrcFor(t: EntryPass) {
    return this.entryPass.myQrSrc(t.code, t.qrUrl ?? null);
  }

  async copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      this.copiedCode.set(code);
      setTimeout(() => this.copiedCode.set(null), 2000);
    } catch {
      alert("No se pudo copiar el código");
    }
  }


  private loadMyQrs() {
    this.qrLoading.set(true);
    this.qrError.set(null);

    this.entryPass
      .getMyTickets()
      .pipe(finalize(() => this.qrLoading.set(false)))
      .subscribe({
        next: ({ data }) =>
          this.myQrs.set((data || []).map((t) => ({ ...t, _open: false }))),
        error: (err) =>
          this.qrError.set(
            err?.error?.message || "No se pudieron cargar tus entradas."
          ),
      });
  }

  private loadMyRaffleTickets() {
    if (!this.profile?.dni) return;

    this.ticketLoading.set(true);
    this.ticketError.set(null);

    this.entryPass
      .getMyRaffleTickets(this.profile.dni)
      .pipe(
        finalize(() => this.ticketLoading.set(false))
      )
      .subscribe({

        next: (resp) => {

          const list = (resp?.events || []).map((e) => ({
            ...e,
            _open: false,
          }));

          this.myRaffleTickets.set(list);
        },

        error: (err) => {

          this.ticketError.set(
            err?.error?.message ||
            err?.message ||
            "No se pudieron cargar los tickets."
          );
        },
      });
  }


  /** Compras de sorteos vigentes que todavía no tienen números. */
  get awaitingNumbers(): PurchaseRow[] {
    const shown = new Set(this.myRaffleTickets().map((x) => x.event.id));
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
    return this.parts.filter((p) => {
      const id = p.event.id;
      if (!id || shown.has(id) || String(p.event.endDate ?? "").slice(0, 10) < today) return false;
      shown.add(id);
      return true;
    });
  }

  isEventConfirmed(eventId?: number): boolean {
    return this.parts.some((p) => p.event.id === eventId && p.status);
  }

  // Botones PDF
  onOpenMyTicketPdf(code: string) {
    this.entryPass.openMyTicketPdfWindow(code);
  }

  onDownloadMyTicketPdf(code: string) {
    this.entryPass.downloadMyTicketPdf(code);
  }

  // Helpers UI
  trackByTicket = (_: number, t: EntryPassVM) => t.id;

  eventName(t: EntryPassVM) {
    return t.event?.name ?? "—";
  }

  eventDate(t: EntryPassVM) {
    return t.event?.startDate ?? t.event?.endDate ?? null;
  }

  toggleTicket(t: EntryPassVM) {
    t._open = !t._open;
    this.myQrs.set(
      this.myQrs().map((x) => (x.id === t.id ? { ...t } : x))
    );
    if (t._open) this.ensureInlinePreview(t.code);
    else this.closePreview(t.code);
  }

  toggleRaffleEvent(event: MyRaffleEvent) {

    event._open = !event._open;

    this.myRaffleTickets.set(
      this.myRaffleTickets().map((x) =>
        x.event.id === event.event.id
          ? { ...event }
          : x
      )
    );
  }

  async onOpenMyTicketPreview(code: string) {
    await this.ensureInlinePreview(code);
  }

}
