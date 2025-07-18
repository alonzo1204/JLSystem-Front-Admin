import { Component, OnInit, ViewEncapsulation } from "@angular/core";
import { ProductService } from "../../core/services/product.service";
import { Product } from "@/app/models/product.model";
import {
  NgbModal,
  NgbModalModule,
  NgbPagination,
  NgbPaginationModule,
} from "@ng-bootstrap/ng-bootstrap";
import { CommonModule, NgForOf, NgIf } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { HeaderComponent } from "@/app/shared/header/header.component";
import { FooterComponent } from "@/app/shared/footer/footer.component";

@Component({
  selector: "app-product",
  standalone: true,
  templateUrl: "./product.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
  imports: [
    CommonModule,
    FormsModule,
    NgbPaginationModule,
    NgbModalModule,
    HeaderComponent,
    FooterComponent,
    NgIf,
    NgForOf,
    FormsModule,
    NgbPagination,
  ],
})
export class ProductComponent implements OnInit {
  products: Product[] = [];
  filteredProducts: Product[] = [];
  selectedProduct: Product | null = null;
  selectedType: number | null = null;

  brands: string[] = [];
  selectedBrand: string = "";
  selectedOrder: string = "recommended";
  showStaticModal: boolean = false;
  currentPage: number = 1;
  pageSize: number = 6;
  activeImageIndex: number = 0;
  searchText: string = '';

  constructor(private productService: ProductService) {}

  encodeURIComponent(text: string): string {
    return encodeURIComponent(text);
  }

  ngOnDestroy(): void {
    document.body.style.overflow = "auto"; // asegura scroll normal al salir
  }
  ngOnInit(): void {
    this.productService.getPublicProductList().subscribe({
      next: (res: Product[]) => {
        this.products = res;
        this.brands = Array.from(
          new Set(res.map((p) => p.brand).filter((b): b is string => !!b))
        ).sort();
        this.applyFilters();
      },
      error: (err) => console.error("❌ Error al obtener productos:", err),
    });
  }

  applyFilters(): void {
    let result = [...this.products];

    if (this.selectedBrand) {
      result = result.filter((p) => p.brand === this.selectedBrand);
    }

    if (this.selectedType !== null) {
      result = result.filter((p) => p.type === this.selectedType);
    }

    const term = this.searchText.toLowerCase().trim();
    if (term) {
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.brand.toLowerCase().includes(term) ||
          p.model.toLowerCase().includes(term)
      );
    }

    if (this.selectedOrder === "price-asc") {
      result.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    } else if (this.selectedOrder === "price-desc") {
      result.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    }

    this.filteredProducts = result;
    this.currentPage = 1;
  }

  resetFilters(): void {
    this.selectedBrand = "";
    this.selectedType = null;
    this.selectedOrder = "recommended";
    this.searchText = '';
    this.applyFilters();
  }

  openProductModal(product: Product): void {
    this.selectedProduct = product;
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
    if (!this.selectedProduct?.imgUrls) return;
    this.activeImageIndex =
      (this.activeImageIndex + 1) % this.selectedProduct.imgUrls.length;
  }

  prevImage(): void {
    if (!this.selectedProduct?.imgUrls) return;
    this.activeImageIndex =
      (this.activeImageIndex - 1 + this.selectedProduct.imgUrls.length) %
      this.selectedProduct.imgUrls.length;
  }

  get paginatedProducts(): Product[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredProducts.slice(start, start + this.pageSize);
  }
}


