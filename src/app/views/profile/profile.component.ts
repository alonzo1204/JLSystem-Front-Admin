import {
  Component,
  OnInit,
  ViewEncapsulation,
  inject,
  signal,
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
import { ActivatedRoute } from "@angular/router";
import { OnDestroy } from "@angular/core";
import { Router } from "@angular/router";

import { of } from "rxjs";
import { catchError, finalize } from "rxjs/operators";

import { ClientService } from "@/app/core/services/client.service";
import { HeaderComponent } from "@/app/shared/header/header.component";
import { FooterComponent } from "@/app/shared/footer/footer.component";

// ⬇️ Usa tu modelo (sin duplicarlo)
import type { Client } from "@/app/models/client.model";

type Gender = "M" | "F" | "Otro";

// Si quieres, luego lo mueves a su propio archivo.
interface Participation {
  id: number;
  dni: string;
  amountPaid?: number | null;
  status?: string | null;
  createdAt?: string | null;
  event?: { id: number; name: string; eventCode?: string; date?: string };
  Event?: { id: number; name: string; eventCode?: string; date?: string };
}

@Component({
  selector: "app-profile",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    HeaderComponent,
    FooterComponent,
  ],
  templateUrl: "./profile.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
})
export class ProfileComponent implements OnInit {
  // DI
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private clientService = inject(ClientService);

  // State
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
  deactivating = signal<boolean>(false);
  deactivateError = signal<string | null>(null);
  deactivateDone = signal<boolean>(false);
  showDeactivateModal = signal<boolean>(false);
  deactivateForm!: FormGroup;
  redirecting = signal<boolean>(false);
  countdown = signal<number>(6);
  private redirectTimer: any = null;
  clientId!: number;
  profile!: Client;

  form!: FormGroup;
  pwdForm!: FormGroup;

  parts: Participation[] = [];
  partsError: string | null = null;
  private router = inject(Router);

  private readonly PW_POLICY = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,}$/;

  // ---------- Validators ----------
  private passwordsMatchValidator() {
    return (group: AbstractControl): ValidationErrors | null => {
      const np = group.get("newPassword")?.value ?? "";
      const cp = group.get("confirmPassword")?.value ?? "";
      return np && cp && np !== cp ? { mismatch: true } : null;
    };
  }

  ngOnInit(): void {
    // 1) ID desde cache o ruta
    const cached = this.readClientData();
    if (cached) {
      this.clientId = cached.id;
      // Hidratamos para evitar parpadeo en UI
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
        createdAt: (cached as any).createdAt ?? new Date().toISOString(),
        updatedAt: (cached as any).updatedAt ?? new Date().toISOString(),
      } as Client;
    } else {
      this.clientId = this.resolveClientId() ?? NaN;
    }

    // Forms
    this.buildForms();
    if (this.profile) this.patchFormFromProfile(this.profile);

    // 2) Fetch real
    this.loadProfile();
  }

  ngOnDestroy() {
    if (this.redirectTimer) clearInterval(this.redirectTimer);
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
        newPassword: [
          "",
          [Validators.required, Validators.pattern(this.PW_POLICY)],
        ],
        confirmPassword: ["", [Validators.required]],
      },
      { validators: [this.passwordsMatchValidator()] }
    );

    // ✅ formulario del modal de desactivación
    this.deactivateForm = this.fb.group({
      currentPassword: ["", [Validators.required, Validators.minLength(6)]],
      reason: ["", [Validators.maxLength(200)]],
    });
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
          console.error("Error cargando perfil", e);
          this.profileError.set(e?.message || "No se pudo cargar el perfil.");
        },
      });
  }

  private loadParticipations(dni: string) {
    this.loadingParts.set(true);
    this.partsError = null;

    this.clientService
      .getParticipationByDni(dni)
      .pipe(
        catchError((err) => {
          this.partsError =
            err?.error?.message || "No se pudieron cargar las participaciones";
          return of([]);
        }),
        finalize(() => this.loadingParts.set(false))
      )
      .subscribe((rows: any[]) => {
        this.parts = (rows || []).map((r) => ({
          ...r,
          event: r.event ?? r.Event ?? null,
        }));
      });
  }

  // ---------- Getters ----------
  get f() {
    return this.form.controls;
  }
  get p() {
    return this.pwdForm.controls;
  }

  get fullName(): string {
    if (!this.profile) return "";
    return [this.profile.firstName, this.profile.lastName]
      .filter(Boolean)
      .join(" ");
  }

  get verifiedLabel(): string {
    return this.profile?.isVerified ? "Verificado" : "No verificado";
  }

  // (si usas un link de referencia)
  get profileHtmlUrl(): string {
    return `/api/clients/profile/${this.clientId}`;
  }

  get age(): number | null {
    const b = this.dateOnly(this.profile?.birthday);
    if (!b) return null;
    const [y, m, d] = b.split("-").map(Number);
    const today = new Date();
    let age = today.getFullYear() - y;
    if (
      today.getMonth() + 1 < m ||
      (today.getMonth() + 1 === m && today.getDate() < d)
    )
      age--;
    return age;
  }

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
        console.error("Error actualizando perfil", e);
        this.saveError.set(
          e?.error?.message || "No se pudo actualizar el perfil."
        );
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
        next: () => {
          this.pwdSaved.set(true);
          setTimeout(() => this.pwdSaved.set(false), 2500);
          this.pwdForm.reset();
        },
        error: (e) => {
          const msg = (e?.error?.message || e?.message || "").toLowerCase();
          if (
            e?.status === 400 ||
            e?.status === 401 ||
            e?.status === 403 ||
            msg.includes("incorrect") ||
            msg.includes("invalid") ||
            msg.includes("actual")
          ) {
            this.p["currentPassword"].setErrors({ invalidCurrent: true });
          }
          this.pwdError.set(this.humanizePwdError(e));
        },
      });
  }

  private humanizePwdError(e: any): string {
    const msg = (e?.error?.message || e?.message || "").toLowerCase();
    if (
      msg.includes("incorrect") ||
      msg.includes("invalid") ||
      msg.includes("actual")
    ) {
      return "La contraseña actual es incorrecta.";
    }
    return "No se pudo actualizar la contraseña. Inténtalo de nuevo.";
  }

  onDeleteAccount() {
    const ok = confirm(
      "¿Seguro que deseas eliminar tu cuenta? Esta acción es permanente."
    );
    if (!ok) return;

    this.deleting.set(true);
    this.clientService
      .deleteClient(this.clientId)
      .pipe(finalize(() => this.deleting.set(false)))
      .subscribe({
        next: () => {
          localStorage.clear();
          window.location.href = "/login";
        },
        error: (e) => {
          if (e?.status === 403) {
            alert(
              "No tienes permisos para eliminar desde esta ruta (403). " +
                "Esta operación suele ser solo para administradores."
            );
          } else if (e?.status === 401) {
            alert("Sesión expirada (401). Vuelve a iniciar sesión.");
          } else if (e?.status === 404) {
            alert("Cliente no encontrado (404).");
          } else {
            console.error("Error eliminando cuenta", e);
            alert("No se pudo eliminar la cuenta. Inténtalo de nuevo.");
          }
        },
      });
  }

  onDeactivateAccount() {
    const ok = confirm(
      "¿Seguro que deseas desactivar tu cuenta?\n" +
        "No se eliminarán tus datos y podrás reactivarla más adelante."
    );
    if (!ok) return;

    // Puedes pedir la contraseña actual desde el formulario de password
    const currentPassword = (this.p?.["currentPassword"]?.value || "").trim();

    this.deactivateError.set(null);
    this.deactivating.set(true);

    this.clientService
      .deactivateAccount(this.clientId, { currentPassword })
      .pipe(finalize(() => this.deactivating.set(false)))
      .subscribe({
        next: () => {
          this.deactivateDone.set(true);
          localStorage.clear();
          window.location.href = "/login";
        },
        error: (e) => {
          const msg =
            e?.error?.error ||
            e?.error?.message ||
            e?.message ||
            "No se pudo desactivar la cuenta";
          this.deactivateError.set(msg);
          if (msg.toLowerCase().includes("contraseña")) {
            this.p?.["currentPassword"]?.setErrors({ invalidCurrent: true });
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
      } catch {}
    }
    return null;
  }

  // Avatar por defecto (local)
  defaultAvatar = "assets/img-webp/profile.webp";
  private readonly imgExt = /\.(png|jpe?g|webp|gif|avif)$/i;

  get avatarUrl(): string {
    const raw = (this.profile?.imageUrl || "").trim();
    if (!raw) return this.defaultAvatar;

    const url = raw.startsWith("http://")
      ? raw.replace("http://", "https://")
      : raw;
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
    } catch {
      return null;
    }
  }

  openDeactivateModal() {
    this.deactivateError.set(null);
    this.deactivateForm.reset();
    this.showDeactivateModal.set(true);
    // foco al input
    setTimeout(() => document.getElementById("deactPwd")?.focus(), 0);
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

          // Mostrar bloque de redirección con contador
          this.redirecting.set(true);
          this.countdown.set(3);

          this.redirectTimer = setInterval(() => {
            const n = this.countdown() - 1;
            this.countdown.set(n);
            if (n <= 0) {
              clearInterval(this.redirectTimer);
              this.redirectTimer = null;
              localStorage.clear();
              this.router.navigateByUrl("/"); // o '/home'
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
            this.deactivateForm
              .get("currentPassword")
              ?.setErrors({ invalidCurrent: true });
          }
        },
      });
  }

  // Si cierras manualmente el modal antes de redirigir:
  closeDeactivateModal() {
    if (this.redirectTimer) {
      clearInterval(this.redirectTimer);
      this.redirectTimer = null;
    }
    this.redirecting.set(false);
    // ... tu lógica de cierre
  }
}
