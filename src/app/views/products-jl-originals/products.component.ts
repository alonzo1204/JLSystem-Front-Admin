// src/app/views/products/products.component.ts
import { Component, OnInit, ViewChild, TemplateRef } from "@angular/core";
import { NgIf, NgForOf } from "@angular/common";
import { NgbModal, NgbPagination } from "@ng-bootstrap/ng-bootstrap";
import { Product } from "@/app/models/product.model";
import { FormsModule } from "@angular/forms";
import { ProductService } from "@core/services/product.service";
import { ListProductsComponent } from "./components/list-product/list-products.component";
import { EditProductsComponent } from "./components/edit-product/edit-products.component";
import { AddProductsComponent } from "./components/add-product/add-products.component";
import { ImportCatalogComponent } from "./components/import-catalog/import-catalog.component";

@Component({
  selector: "app-products",
  standalone: true,
  imports: [
    NgIf,
    NgForOf,
    FormsModule,
    NgbPagination,
    ListProductsComponent,
    EditProductsComponent,
    AddProductsComponent,
    ImportCatalogComponent,
  ],
  templateUrl: "./products.component.html",
})
export class ProductsComponent implements OnInit {
  products: Product[] = [];
  filter: string = "";
  /** Campo de orden; con «-» delante, descendente */
  sort = "";
  filtered: Product[] = [];
  currentPage = 1;
  itemsPerPage = 20;
  collectionSize = 0;
  paginated: Product[] = [];

  selectedProduct!: Product;
  isLoadingImage = false;
  modalRef: any;
  selectedImages: string[] = [];
  enlargedImageUrl: string = "";
  @ViewChild("photoModal") photoModal!: TemplateRef<any>;
  @ViewChild("zoomModal") zoomModal!: TemplateRef<any>;
  @ViewChild("editModal") editModal!: TemplateRef<any>;
  @ViewChild("addModal") addModal!: TemplateRef<any>;
  @ViewChild("importModal") importModal!: TemplateRef<any>;
  constructor(
    private productService: ProductService,
    private modal: NgbModal
  ) { }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.productService.getAdminProductListJLO().subscribe({
      next: (d) => {
        this.products = d;
        this.applyFilter(false);
      },
    });
  }

  applyFilter(resetPage = true): void {
    const term = this.filter.toLowerCase().trim();
    this.filtered = term
      ? this.products.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.brand.toLowerCase().includes(term)
      )
      : [...this.products];
    this.sortFiltered();
    this.collectionSize = this.filtered.length;
    const pages = Math.max(1, Math.ceil(this.collectionSize / this.itemsPerPage));
    this.currentPage = resetPage ? 1 : Math.min(this.currentPage, pages);
    this.updatePage();
  }

  private sortFiltered(): void {
    if (!this.sort) return;
    const step = this.sort.startsWith("-") ? -1 : 1;
    const field = this.sort.replace("-", "") as "name" | "brand" | "price" | "stock";
    this.filtered.sort((a, b) => {
      const [x, y] = [a[field], b[field]];
      // Sin dato, siempre al final
      if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
      return field === "name" || field === "brand"
        ? step * String(x).localeCompare(String(y), "es")
        : step * (Number(x) - Number(y));
    });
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

  openImport(): void {
    this.modal.open(this.importModal, {
      size: "lg",
      scrollable: true,
      backdrop: "static",
      keyboard: false,
    });
  }

  openEdit(p: Product): void {
    this.selectedProduct = { ...p };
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

  onToggleProductStatus(event: { id: number; status: boolean }) {
    this.productService
      .updateProduct(event.id, { status: event.status })
      .subscribe({
        next: () => {

        },
        error: (err) => {
          console.error("Error al cambiar estado", err);
        },
      });
  }
}
