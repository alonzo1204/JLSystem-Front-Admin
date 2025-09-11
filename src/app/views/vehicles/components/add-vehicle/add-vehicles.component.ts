// src/app/views/vehicles/components/add-vehicle/add-vehicles.component.ts
import {
  Component,
  EventEmitter,
  Input,
  Output,
  TemplateRef,
  ViewChild,
  OnInit,
} from "@angular/core";
import { NgIf, NgForOf, NgClass } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";

import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { VehicleService } from "@core/services/vehicle.service";
import { Vehicle } from "@/app/models/vehicle.model";
import { BrandsService } from "@core/services/brands.service";

// Ubigeo
import {
  UbigeoService,
  UbigeoOption,
} from "@core/services/ubigeo.service";

@Component({
  selector: "app-add-vehicle",
  standalone: true,
  imports: [NgIf, NgForOf, NgClass, FormsModule],
  templateUrl: "./add-vehicles.component.html",
})
export class AddVehiclesComponent implements OnInit {
  @Input() modalRef!: any;
  @Output() created = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  @ViewChild("createSuccessModal") createSuccessModal!: TemplateRef<any>;
  @ViewChild("addBrandModal") addBrandModal!: TemplateRef<any>;

  newVehicle: Vehicle = this.getEmptyVehicle();
  uploading = false;
  showValidation = false;

  // ===== Marcas (dinámico)
  brands: string[] = [];
  readonly OTHER_VALUE = "__other";
  newBrandName = "";
  addingBrand = false;

  // ===== Ubigeo (Perú)
  departments: UbigeoOption[] = [];
  provinces: UbigeoOption[] = [];
  districts: UbigeoOption[] = [];

  selectedDepartmentName: string | null = null;
  selectedProvinceName: string | null = null;
  selectedDistrictName: string | null = null;

  constructor(
    private modalService: NgbModal,
    private vehicleService: VehicleService,
    private firebaseService: FirebaseStorageService,
    private brandsService: BrandsService,
    private ubigeo: UbigeoService
  ) {}

  // -------------------- INIT --------------------
  ngOnInit(): void {
    this.loadBrands();
    this.loadDepartments();
  }

  // -------------------- MARCAS --------------------
  private loadBrands(): void {
    this.brandsService.list().subscribe({
      next: (list: any[]) => {
        // Soporta ["Honda", ...] o [{name:"Honda"}, ...]
        const names = (list ?? [])
          .map((x: any) => (typeof x === "string" ? x : x?.name))
          .filter(Boolean)
          .map((s: string) => s.trim());

        this.brands = Array.from(new Set(names)).sort((a, b) =>
          a.localeCompare(b, "es", { sensitivity: "base" })
        );
        console.log("marcas", this.brands)
      },
      error: (err) => {
        console.error("Error listando marcas:", err);
        this.brands = [];
      },
    });
  }

  onBrandChange(value: string | null): void {
    if (value === this.OTHER_VALUE) {
      // Limpia y abre el modal para nueva marca
      this.newBrandName = "";
      this.newVehicle.brand = ""; // evita que quede "__other"
      this.modalService.open(this.addBrandModal, { centered: true });
    }
  }

  saveNewBrand(modalRef: any): void {
    const name = (this.newBrandName || "").trim();
    if (!name) return;

    this.addingBrand = true;
    this.brandsService.create(name).subscribe({
      next: (created: any) => {
        const brandName: string = created?.name ?? name;

        if (!this.brands.includes(brandName)) {
          this.brands = [...this.brands, brandName].sort((a, b) =>
            a.localeCompare(b, "es", { sensitivity: "base" })
          );
        }
        this.newVehicle.brand = brandName; // seleccionar automáticamente
        this.addingBrand = false;
        modalRef.close();
      },
      error: (err) => {
        console.error("Error creando marca:", err);
        this.addingBrand = false;
        modalRef.dismiss();
        alert("No se pudo crear la marca. Verifica el token y permisos de admin.");
      },
    });
  }

  // -------------------- UBIGEO --------------------
  private loadDepartments(): void {
    this.ubigeo.getDepartments().subscribe({
      next: (deps) => (this.departments = deps),
      error: (err) => console.error("Ubigeo: error cargando departamentos", err),
    });
  }

  onDepartmentChange(): void {
    this.selectedProvinceName = null;
    this.selectedDistrictName = null;
    this.provinces = [];
    this.districts = [];
    this.composeDistrict();

    if (!this.selectedDepartmentName) return;
    this.ubigeo
      .getProvincesByDepartment(this.selectedDepartmentName)
      .subscribe({
        next: (prov) => (this.provinces = prov),
        error: (err) =>
          console.error("Ubigeo: error cargando provincias", err),
      });
  }

  onProvinceChange(): void {
    this.selectedDistrictName = null;
    this.districts = [];
    this.composeDistrict();

    if (!this.selectedDepartmentName || !this.selectedProvinceName) return;
    this.ubigeo
      .getDistricts(this.selectedDepartmentName, this.selectedProvinceName)
      .subscribe({
        next: (dist) => (this.districts = dist),
        error: (err) =>
          console.error("Ubigeo: error cargando distritos", err),
      });
  }

  onDistrictChange(): void {
    this.composeDistrict();
  }

  private composeDistrict(): void {
    // Guarda "Dep - Prov - Dist" o vacío si falta info
    const parts = [
      this.selectedDepartmentName,
      this.selectedProvinceName,
      this.selectedDistrictName,
    ].filter(Boolean);
    this.newVehicle.district = parts.length ? parts.join(" - ") : "";
  }

  // -------------------- IMÁGENES --------------------
  async onFileSelected(event: any): Promise<void> {
    const files = event.target.files as FileList;
    if (!files || files.length === 0) return;

    this.uploading = true;
    try {
      for (const file of Array.from(files)) {
        const url = await this.firebaseService.uploadImage(
          file,
          "used-vehicles"
        );
        this.newVehicle.imgUrls.push(url);
      }
    } catch (error) {
      console.error("Error al subir imágenes:", error);
    } finally {
      this.uploading = false;
    }
  }

  removeImage(index: number): void {
    if (index >= 0 && index < this.newVehicle.imgUrls.length) {
      this.newVehicle.imgUrls.splice(index, 1);
    }
  }

  // -------------------- GUARDAR --------------------
  save(): void {
    this.showValidation = true;

    // Validaciones mínimas
    if (!this.newVehicle.name?.trim()) return;
    if ((this.newVehicle?.price ?? 0) <= 0) return;
    // Marca recomendada (si ya elegiste “Otra marca…”, se setea después de crearla)
    if (!this.newVehicle.brand?.trim()) return;

    this.vehicleService.createVehicle(this.newVehicle).subscribe({
      next: () => {
        this.created.emit();
        this.close.emit();
        this.openSuccessModal();
      },
      error: (err) => console.error("Error al guardar vehículo", err),
    });
  }

  // -------------------- UTIL --------------------
  private openSuccessModal(): void {
    const ref = this.modalService.open(this.createSuccessModal, {
      centered: true,
    });
    ref.result.finally(() => {
      this.resetForm();
      this.modalRef.close();
    });
  }

  private resetForm(): void {
    this.newVehicle = this.getEmptyVehicle();
    this.uploading = false;
    this.showValidation = false;

    // Limpia ubigeo
    this.selectedDepartmentName = null;
    this.selectedProvinceName = null;
    this.selectedDistrictName = null;
    this.provinces = [];
    this.districts = [];
  }

  private getEmptyVehicle(): Vehicle {
    return {
      name: "",
      brand: "",
      model: "",
      description: "",
      year: null,
      technicalInspection: false,
      soat: false,
      mileage: null,
      lastMaintenance: "",
      price: null,
      status: true,
      type: "used",
      district: "",              // aquí guardaremos "Dep - Prov - Dist"
      ownerCount: null,
      paymentMethod: "",
      imgUrls: [],
    };
  }
}
