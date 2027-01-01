import { Component, OnInit, OnDestroy, ViewEncapsulation } from "@angular/core";
import { NgbCollapseModule, NgbPagination } from "@ng-bootstrap/ng-bootstrap";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";
import { SellVehicleComponent } from "@/app/shared/sell-vehicle/sell-vehicle.component";
import { Vehicle } from "@/app/models/vehicle.model";
import { VehicleService } from "@core/services/vehicle.service";
import { FormsModule } from "@angular/forms";
import { NgForOf, NgIf } from "@angular/common";
import {
  NgbModal,
  NgbModalModule,
  NgbPaginationModule,
} from "@ng-bootstrap/ng-bootstrap";
import { CommonModule } from "@angular/common";

@Component({
  selector: "app-vehicle",
  templateUrl: "./vehicle.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NgbPaginationModule,
    NgbModalModule,
    HeaderComponent,
    FooterComponent,
    SellVehicleComponent,
    NgIf,
    NgForOf,
    FormsModule,
    NgbPagination,
  ],
})
export class VehicleComponent implements OnInit {
  vehicles: Vehicle[] = [];
  filteredVehicles: Vehicle[] = [];
  selectedVehicle: Vehicle | null = null;

  brands: string[] = [];
  selectedBrand: string = "";
  selectedOrder: string = "recommended";
  showStaticModal: boolean = false;
  currentPage: number = 1;
  pageSize: number = 18;
  activeImageIndex: number = 0;

  constructor(private vehicleService: VehicleService) {}

  ngOnInit(): void {
    this.vehicleService.getUsedPublicVehicleList().subscribe({
      next: (res: Vehicle[]) => {
        this.vehicles = res;
        this.brands = Array.from(
          new Set(res.map((v) => v.brand).filter((b): b is string => !!b))
        ).sort();
        this.applyFilters();
      },
      error: (err) => console.error("❌ Error al obtener vehículos:", err),
    });
  }

  ngOnDestroy(): void {
    document.body.style.overflow = "auto"; // asegura scroll normal al salir
  }

  encodeURIComponent(text: string): string {
    return encodeURIComponent(text);
  }

  applyFilters(): void {
    let result = [...this.vehicles];

    if (this.selectedBrand) {
      result = result.filter((v) => v.brand === this.selectedBrand);
    }

    if (this.selectedOrder === "price-asc") {
      result.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    } else if (this.selectedOrder === "price-desc") {
      result.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    }

    this.filteredVehicles = result;
    this.currentPage = 1;
  }

  resetFilters(): void {
    this.selectedBrand = "";
    this.selectedOrder = "recommended";
    this.applyFilters();
  }

  openVehicleModal(vehicle: Vehicle): void {
    this.selectedVehicle = vehicle;
    this.activeImageIndex = 0;
    this.showStaticModal = true;
    document.body.style.overflow = "hidden";
    document.body.classList.add("modal-open-dark");
  }

  closeStaticModal(): void {
    this.showStaticModal = false;
    document.body.style.overflow = "auto";
    document.body.classList.remove("modal-open-dark");
  }

  nextImage(): void {
    if (!this.selectedVehicle?.imgUrls) return;
    this.activeImageIndex =
      (this.activeImageIndex + 1) % this.selectedVehicle.imgUrls.length;
  }

  prevImage(): void {
    if (!this.selectedVehicle?.imgUrls) return;
    this.activeImageIndex =
      (this.activeImageIndex - 1 + this.selectedVehicle.imgUrls.length) %
      this.selectedVehicle.imgUrls.length;
  }

  get paginatedVehicles(): Vehicle[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredVehicles.slice(start, start + this.pageSize);
  }
  getPriceInDollarsRounded(priceInSoles?: number | null): number {
    if (priceInSoles == null) return 0;
    const tipoCambio = 3.6;
    return Math.ceil(priceInSoles / tipoCambio);
  }
}
