import { Component, DestroyRef, ElementRef, EventEmitter, Input, OnDestroy, OnInit, Output, computed, inject, signal } from "@angular/core";
import { DecimalPipe } from "@angular/common";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { finalize } from "rxjs";
import type { Client } from "@/app/models/client.model";
import type { SellerDeclaration, SubmissionInput, VehicleSubmission } from "@/app/models/vehicle-submission.model";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { UbigeoOption, UbigeoService } from "@core/services/ubigeo.service";
import { VehicleSubmissionService } from "@core/services/vehicle-submission.service";

interface Photo {
  /** Vista previa local o dirección ya subida */
  preview: string;
  url: string | null;
}

const MAX_PHOTOS = 4;
const OTHER_BRAND = "__other";

/** Los mismos datos del registro de motos usadas del panel, más el celular */
@Component({
  selector: "app-vehicle-form",
  standalone: true,
  imports: [DecimalPipe, ReactiveFormsModule],
  templateUrl: "./vehicle-form.component.html",
  styleUrl: "./vehicle-form.component.scss",
})
export class VehicleFormComponent implements OnInit, OnDestroy {
  @Input() client?: Client;
  /** Anuncio que se corrige; sin él, es uno nuevo */
  @Input() item: VehicleSubmission | null = null;
  @Output() sent = new EventEmitter<VehicleSubmission>();
  @Output() cancel = new EventEmitter<void>();

  private readonly fb = inject(FormBuilder);
  private readonly service = inject(VehicleSubmissionService);
  private readonly storage = inject(FirebaseStorageService);
  private readonly ubigeo = inject(UbigeoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly maxPhotos = MAX_PHOTOS;
  readonly otherBrand = OTHER_BRAND;
  readonly maxYear = new Date().getFullYear() + 1;
  readonly today = new Date().toLocaleDateString("en-CA");
  readonly paymentMethods = ["Efectivo", "Transferencia", "Financiamiento"];

  readonly photos = signal<Photo[]>([]);
  readonly uploading = computed(() => this.photos().some((photo) => !photo.url));
  readonly photoError = signal("");
  readonly dragging = signal(false);

  readonly brands = signal<string[]>([]);
  readonly departments = signal<UbigeoOption[]>([]);
  readonly provinces = signal<UbigeoOption[]>([]);
  readonly districts = signal<UbigeoOption[]>([]);

  /** Viene del servidor, que guarda el mismo texto como constancia */
  readonly pledge = signal<SellerDeclaration | null>(null);
  readonly pledgeFailed = signal(false);
  readonly agreed = signal(false);

  readonly submitted = signal(false);
  readonly sending = signal(false);
  readonly error = signal("");

  readonly form = this.fb.group({
    brand: ["", Validators.required],
    newBrand: ["", Validators.maxLength(60)],
    model: ["", [Validators.required, Validators.maxLength(80)]],
    year: [null as number | null, [Validators.required, Validators.min(1950), Validators.max(this.maxYear), Validators.pattern(/^\d+$/)]],
    mileage: [null as number | null, [Validators.required, Validators.min(0), Validators.max(2000000), Validators.pattern(/^\d+$/)]],
    price: [null as number | null, [Validators.required, Validators.min(1), Validators.max(1000000)]],
    ownerCount: [null as number | null, [Validators.min(1), Validators.max(50), Validators.pattern(/^\d+$/)]],
    paymentMethod: [""],
    lastMaintenance: [""],
    soat: [false],
    technicalInspection: [false],
    department: ["", Validators.required],
    province: ["", Validators.required],
    district: ["", Validators.required],
    description: ["", Validators.maxLength(2000)],
    name: ["", [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    phone: ["", [Validators.required, Validators.pattern(/^\s*9(\s?\d){8}\s*$/)]],
  });

  ngOnInit(): void {
    this.fill();
    this.loadPledge();
    // Al corregir, el aviso general ya no corresponde
    this.form.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.error.set(""));

    this.service.brands().subscribe({
      next: (brands) => {
        this.brands.set(brands.filter((brand) => brand !== "Otros"));
        const current = this.item?.brand;
        if (current && !brands.includes(current)) this.typeBrand(current);
      },
      // Sin la lista, la marca se escribe
      error: () => this.typeBrand(this.item?.brand ?? ""),
    });
    this.ubigeo.getDepartments().subscribe((list) => this.departments.set(list));
  }

  loadPledge(): void {
    this.pledgeFailed.set(false);
    this.service.declaration().subscribe({
      next: (pledge) => this.pledge.set(pledge),
      error: () => this.pledgeFailed.set(true),
    });
  }

  ngOnDestroy(): void {
    this.photos().forEach((photo) => this.release(photo));
  }

  private fill(): void {
    const item = this.item;
    if (!item) {
      this.form.patchValue({
        name: [this.client?.firstName, this.client?.lastName].filter(Boolean).join(" "),
        phone: (this.client?.phone ?? "").replace(/^\+?51(?=9\d{8}$)/, ""),
      });
      return;
    }
    const [department = "", province = "", district = ""] = item.district.split(" - ");
    this.form.patchValue({
      ...item,
      price: Number(item.price),
      paymentMethod: item.paymentMethod ?? "",
      lastMaintenance: item.lastMaintenance ?? "",
      description: item.description ?? "",
      department,
      province,
      district,
    });
    this.photos.set(item.imgUrls.map((url) => ({ preview: url, url })));
    this.loadProvinces(department);
    this.loadDistricts(department, province);
  }

  private typeBrand(name: string): void {
    this.form.patchValue({ brand: OTHER_BRAND, newBrand: name });
  }

  // ---------- ubicación ----------

  onDepartment(): void {
    this.form.patchValue({ province: "", district: "" });
    this.districts.set([]);
    this.loadProvinces(this.form.value.department!);
  }

  onProvince(): void {
    this.form.patchValue({ district: "" });
    this.loadDistricts(this.form.value.department!, this.form.value.province!);
  }

  private loadProvinces(department: string): void {
    this.ubigeo.getProvincesByDepartment(department).subscribe((list) => this.provinces.set(list));
  }

  private loadDistricts(department: string, province: string): void {
    this.ubigeo.getDistricts(department, province).subscribe((list) => this.districts.set(list));
  }

  // ---------- fotos ----------

  onFiles(input: HTMLInputElement): void {
    this.addPhotos(Array.from(input.files ?? []));
    input.value = ""; // permite volver a elegir la misma foto
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.addPhotos(Array.from(event.dataTransfer?.files ?? []));
  }

  private addPhotos(files: File[]): void {
    const room = MAX_PHOTOS - this.photos().length;
    this.photoError.set(
      files.length > room ? `Puedes subir hasta ${MAX_PHOTOS} fotos. Dejamos fuera las que sobraban.` : ""
    );
    files.slice(0, room).forEach((file) => this.upload(file));
  }

  private async upload(file: File): Promise<void> {
    const photo: Photo = { preview: URL.createObjectURL(file), url: null };
    this.photos.update((photos) => [...photos, photo]);
    try {
      const url = await this.storage.uploadPhoto(file, "used-vehicles");
      this.photos.update((photos) =>
        photos.map((other) => (other === photo ? { ...photo, url } : other))
      );
    } catch {
      if (!this.photos().includes(photo)) return; // ya la quitó
      this.removePhoto(photo);
      this.photoError.set(`No pudimos subir «${file.name}». Prueba con otra foto en JPG o PNG.`);
    }
  }

  removePhoto(photo: Photo): void {
    this.photoError.set("");
    this.release(photo);
    this.photos.update((photos) => photos.filter((other) => other !== photo));
  }

  makeCover(photo: Photo): void {
    this.photos.update((photos) => [photo, ...photos.filter((other) => other !== photo)]);
  }

  private release(photo: Photo): void {
    if (photo.preview.startsWith("blob:")) URL.revokeObjectURL(photo.preview);
  }

  // ---------- envío ----------

  invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  get brandMissing(): boolean {
    const { brand, newBrand } = this.form.getRawValue();
    return this.submitted() && (!brand || (brand === OTHER_BRAND && !newBrand?.trim()));
  }

  submit(): void {
    if (this.sending() || !this.agreed()) return;
    this.submitted.set(true);
    this.error.set("");

    if (!this.photos().length) this.photoError.set("Sube al menos una foto de tu moto.");
    if (this.form.invalid || this.brandMissing || !this.photos().length) {
      this.error.set("Revisa los datos marcados en rojo.");
      setTimeout(() => this.focusFirstError());
      return;
    }
    if (this.uploading()) {
      this.error.set("Espera un momento: tus fotos se están subiendo.");
      return;
    }

    this.sending.set(true);
    this.service
      .send(this.payload(), this.item?.id)
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: (saved) => this.sent.emit(saved),
        error: (err) =>
          this.error.set(err?.error?.message || "No pudimos enviar tu moto. Revisa tu conexión e inténtalo de nuevo."),
      });
  }

  private payload(): SubmissionInput & { declarationVersion: string } {
    const v = this.form.getRawValue();
    return {
      name: v.name!.trim(),
      phone: v.phone!.replace(/\s/g, ""),
      brand: v.brand === OTHER_BRAND ? v.newBrand!.trim() : v.brand!,
      model: v.model!.trim(),
      year: Number(v.year),
      mileage: Number(v.mileage),
      price: Number(v.price),
      ownerCount: v.ownerCount || null,
      district: [v.department, v.province, v.district].join(" - "),
      paymentMethod: v.paymentMethod || null,
      lastMaintenance: v.lastMaintenance || null,
      soat: !!v.soat,
      technicalInspection: !!v.technicalInspection,
      description: v.description?.trim() || null,
      imgUrls: this.photos().map((photo) => photo.url!),
      declarationVersion: this.pledge()!.version,
    };
  }

  private focusFirstError(): void {
    const field = this.host.nativeElement.querySelector<HTMLElement>(
      ".is-wrong input, .is-wrong select, .is-wrong textarea"
    );
    field?.focus({ preventScroll: true });
    field?.closest(".is-wrong")?.scrollIntoView({ block: "center" });
  }
}
