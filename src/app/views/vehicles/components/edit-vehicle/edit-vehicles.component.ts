// src/app/views/vehicles/components/edit-vehicle/edit-vehicles.component.ts
import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  TemplateRef,
  ViewChild,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Vehicle } from "@/app/models/vehicle.model";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { VehicleService } from "@core/services/vehicle.service";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";

// Ubigeo (por NOMBRE)
import { UbigeoService, UbigeoOption } from "@core/services/ubigeo.service";

// Marcas dinámicas (backend)
import { BrandsService } from "@core/services/brands.service";

@Component({
  selector: "app-edit-vehicle",
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: "./edit-vehicles.component.html",
})
export class EditVehiclesComponent implements OnInit {
  @Input() selectedVehicle!: Vehicle;
  @Input() isLoadingImage: boolean = false;
  @Input() modalRef: any;
  @Output() close = new EventEmitter<void>();
  @Output() updated = new EventEmitter<void>();
  @ViewChild("updateSuccessModal") updateSuccessModal!: TemplateRef<any>;
  @ViewChild("addBrandModal") addBrandModal!: TemplateRef<any>;

  editableVehicle!: Vehicle;
  uploading = false;
  showValidation = false;

  // ===== Ubigeo (por nombre) =====
  departments: UbigeoOption[] = [];
  provinces: UbigeoOption[] = [];
  districts: UbigeoOption[] = [];

  selectedDepartmentName: string | null = null;
  selectedProvinceName: string | null = null;
  selectedDistrictName: string | null = null;

  // ===== Marcas dinámicas =====
  brands: string[] = [];
  readonly OTHER_VALUE = "__other";
  newBrandName = "";
  addingBrand = false;

  constructor(
    private modalService: NgbModal,
    private vehicleService: VehicleService,
    private firebaseService: FirebaseStorageService,
    private ubigeo: UbigeoService,
    private brandsService: BrandsService
  ) {}

  ngOnInit(): void {
    // Copia editable segura
    this.editableVehicle = { ...this.selectedVehicle };
    if (!this.editableVehicle.imgUrls) this.editableVehicle.imgUrls = [];
    this.editableVehicle.type = "used";

    // 1) Cargar marcas dinámicas
    this.loadBrands();

    // 2) Cargar departamentos y precargar cascada si ya hay district guardado
    this.ubigeo.getDepartments().subscribe((deps) => {
      this.departments = deps;

      const { dep, prov, dist } = this.parseDistrictString(
        this.editableVehicle.district || ""
      );

      if (dep) {
        this.selectedDepartmentName = dep;
        this.ubigeo.getProvincesByDepartment(dep).subscribe((provs) => {
          this.provinces = provs;

          if (prov) {
            this.selectedProvinceName = prov;
            this.ubigeo.getDistricts(dep, prov).subscribe((dists) => {
              this.districts = dists;
              if (dist) this.selectedDistrictName = dist;
              this.updateDistrictField();
            });
          } else {
            this.updateDistrictField();
          }
        });
      } else {
        this.updateDistrictField();
      }
    });
  }

  /* ========================= Marcas ========================= */

  private loadBrands(): void {
    console.log("[EditBrands] Llamando brandsService.list()");
    this.brandsService.list().subscribe({
      next: (list) => {
        console.log("[EditBrands] Respuesta backend:", list);
        const set = new Set(
          (list ?? []).map((s) => (s || "").trim()).filter(Boolean)
        );
        this.brands = Array.from(set).sort((a, b) =>
          a.localeCompare(b, "es", { sensitivity: "base" })
        );

        // Si el vehículo tiene una marca que no estaba en la lista, incluirla
        const current = (this.editableVehicle.brand || "").trim();
        if (current && !this.brands.includes(current)) {
          this.brands = [...this.brands, current].sort((a, b) =>
            a.localeCompare(b, "es", { sensitivity: "base" })
          );
        }
      },
      error: (err) => {
        console.error("[EditBrands] Error listando marcas:", err);
        this.brands = [];
      },
    });
  }

  onBrandChange(value: string): void {
    if (value === this.OTHER_VALUE) {
      this.newBrandName = "";
      this.modalService.open(this.addBrandModal, { centered: true });
    }
  }

  saveNewBrand(modalRef: any): void {
    const name = (this.newBrandName || "").trim();
    if (!name) return;
    this.addingBrand = true;

    this.brandsService.create(name).subscribe({
      next: (created) => {
        if (!this.brands.includes(created.name)) {
          this.brands = [...this.brands, created.name].sort((a, b) =>
            a.localeCompare(b, "es", { sensitivity: "base" })
          );
        }
        this.editableVehicle.brand = created.name;
        this.addingBrand = false;
        modalRef.close();
      },
      error: (err) => {
        console.error("[EditBrands] Error creando marca:", err);
        this.addingBrand = false;
        modalRef.dismiss();
        alert(
          "No se pudo crear la marca. Verifica que seas admin y el token sea válido."
        );
      },
    });
  }

  /* ========================= Ubigeo handlers ========================= */

  onDepartmentChange(): void {
    if (!this.selectedDepartmentName) {
      this.provinces = [];
      this.districts = [];
      this.selectedProvinceName = null;
      this.selectedDistrictName = null;
      this.updateDistrictField();
      return;
    }

    this.ubigeo
      .getProvincesByDepartment(this.selectedDepartmentName)
      .subscribe((provs) => {
        this.provinces = provs;
        this.districts = [];
        this.selectedProvinceName = null;
        this.selectedDistrictName = null;
        this.updateDistrictField();
      });
  }

  onProvinceChange(): void {
    if (!this.selectedDepartmentName || !this.selectedProvinceName) {
      this.districts = [];
      this.selectedDistrictName = null;
      this.updateDistrictField();
      return;
    }

    this.ubigeo
      .getDistricts(this.selectedDepartmentName, this.selectedProvinceName)
      .subscribe((dists) => {
        this.districts = dists;
        this.selectedDistrictName = null;
        this.updateDistrictField();
      });
  }

  onDistrictChange(): void {
    this.updateDistrictField();
  }

  /** Actualiza editableVehicle.district: "Dep - Prov - Dist" o "" si incompleto */
  private updateDistrictField(): void {
    if (
      this.selectedDepartmentName &&
      this.selectedProvinceName &&
      this.selectedDistrictName
    ) {
      this.editableVehicle.district = `${this.selectedDepartmentName} - ${this.selectedProvinceName} - ${this.selectedDistrictName}`;
    } else {
      this.editableVehicle.district = "";
    }
  }

  /** Parser robusto del string guardado "Dep - Prov - Dist" */
  private parseDistrictString(value: string): {
    dep?: string;
    prov?: string;
    dist?: string;
  } {
    if (!value) return {};
    if (value.includes(" - ")) {
      const parts = value.split(" - ").map((s) => s.trim());
      if (parts.length >= 3) {
        const [dep, prov, ...rest] = parts;
        return { dep, prov, dist: rest.join(" - ").trim() };
      }
    }
    const raw = value.split("-").map((s) => s.trim());
    if (raw.length >= 3) {
      const dep = raw[0];
      const prov = raw[1];
      const dist = raw.slice(2).join("-").trim();
      return { dep, prov, dist };
    }
    return {};
  }

  /* ========================= Imágenes ========================= */

  async onFileSelected(event: any): Promise<void> {
    const files: FileList = event.target.files;
    if (!files || files.length === 0) return;

    if (this.editableVehicle.imgUrls.length + files.length > 4) {
      alert("Solo se permiten 4 imágenes por vehículo.");
      return;
    }

    this.uploading = true;
    try {
      for (const file of Array.from(files)) {
        const url = await this.firebaseService.uploadImage(
          file,
          "used-vehicles"
        );
        this.editableVehicle.imgUrls.push(url);
      }
    } catch (error) {
      console.error("Error al subir imágenes:", error);
    } finally {
      this.uploading = false;
    }
  }

  removeImage(index: number): void {
    if (this.editableVehicle.imgUrls && index >= 0) {
      this.editableVehicle.imgUrls.splice(index, 1);
    }
  }

  /* ========================= Guardar ========================= */

  submit(): void {
    this.showValidation = true;
    if (!this.editableVehicle.name || this.editableVehicle.price == null)
      return;

    this.vehicleService
      .updateVehicle(this.editableVehicle.id!, this.editableVehicle)
      .subscribe({
        next: () => {
          this.updated.emit();
          this.modalRef.close();
          this.openSuccessModal();
        },
        error: (err) => {
          console.error("Error al actualizar vehículo:", err);
        },
      });
  }

  openSuccessModal(): void {
    const ref = this.modalService.open(this.updateSuccessModal, {
      centered: true,
    });
    ref.result.finally(() => this.close.emit());
  }
}
