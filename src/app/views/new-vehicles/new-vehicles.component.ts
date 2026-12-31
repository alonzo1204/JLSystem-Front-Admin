// src/app/views/vehicles/vehicles.component.ts
import { Component, OnInit, ViewChild, TemplateRef } from "@angular/core";
import { NgIf, NgForOf } from "@angular/common";
import { NgbModal, NgbPagination } from "@ng-bootstrap/ng-bootstrap";
import { Vehicle } from "@/app/models/vehicle.model";
import { FormsModule } from "@angular/forms";
import { VehicleService } from "@core/services/vehicle.service";
import { ListVehiclesComponent } from "./components/list-vehicle/list-vehicles.component";
import { EditVehiclesComponent } from "./components/edit-vehicle/edit-vehicles.component";
import { AddVehiclesComponent } from "./components/add-vehicle/add-vehicles.component";

@Component({
  selector: "app-vehicle",
  standalone: true,
  imports: [
    NgIf,
    NgForOf,
    FormsModule,
    NgbPagination,
    ListVehiclesComponent,
    EditVehiclesComponent,
    AddVehiclesComponent,
  ],
  templateUrl: "./new-vehicles.component.html",
})
export class VehiclesComponent implements OnInit {
  vehicles: Vehicle[] = [];
  filter: string = "";
  filtered: Vehicle[] = [];
  currentPage = 1;
  itemsPerPage = 20;
  collectionSize = 0;
  paginated: Vehicle[] = [];

  selectedVehicle!: Vehicle;
  isLoadingImage = false;
  modalRef: any;
  selectedImages: string[] = [];
  enlargedImageUrl: string = "";

  @ViewChild("photoModal") photoModal!: TemplateRef<any>;
  @ViewChild("zoomModal") zoomModal!: TemplateRef<any>;
  @ViewChild("editModal") editModal!: TemplateRef<any>;
  @ViewChild("addModal") addModal!: TemplateRef<any>;

  constructor(
    private vehicleService: VehicleService,
    private modal: NgbModal
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.vehicleService.getNewVehicleList().subscribe({
      next: (data) => {
        this.vehicles = data;
        this.applyFilter(false);
      },
    });
  }

  applyFilter(resetPage = true): void {
    const term = this.filter.toLowerCase().trim();
    this.filtered = term
      ? this.vehicles.filter(
          (v) =>
            v.name.toLowerCase().includes(term) ||
            v.model?.toLowerCase().includes(term) ||
            v.type?.toLowerCase().includes(term)
        )
      : [...this.vehicles];
    this.collectionSize = this.filtered.length;
    const pages = Math.max(1, Math.ceil(this.collectionSize / this.itemsPerPage));
    this.currentPage = resetPage ? 1 : Math.min(this.currentPage, pages);
    this.updatePage();
  }

  updatePage(): void {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    this.paginated = this.filtered.slice(start, start + this.itemsPerPage);
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.updatePage();
  }

  openAdd(): void {
    this.modalRef = this.modal.open(this.addModal, {
      centered: true,
      size: "lg",
    });
  }

  openEdit(vehicle: Vehicle): void {
    this.selectedVehicle = { ...vehicle }; // aseguramos una copia válida
    this.modalRef = this.modal.open(this.editModal, {
      centered: true,
      size: "lg",
    });
  }


  openPhoto(urls: string[]): void {
    this.selectedImages = urls;
    this.modal.open(this.photoModal, { centered: true, size: "lg" });
  }

  openZoomModal(url: string): void {
    this.enlargedImageUrl = url;
    this.modal.open(this.zoomModal, { centered: true, size: "xl" });
  }

  onCreated(): void {
    this.load();
  }

  onUpdated(): void {
    this.load();
  }

  onToggleVehicleSoat(event: { id: number; soat: boolean }) {
    this.vehicleService.updateVehicle(event.id, { soat: event.soat }).subscribe({
      error: (err) => console.error("Error al cambiar el SOAT", err),
    });
  }

  onToggleVehicleStatus(event: { id: number; status: boolean }) {
    this.vehicleService
      .updateVehicle(event.id, { status: event.status })
      .subscribe({
        next: () => {

        },
        error: (err) => {
          console.error("Error al cambiar estado", err);
        },
      });
  }
}
