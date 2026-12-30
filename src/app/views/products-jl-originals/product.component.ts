  
import {
  Component,
  OnInit,
  OnDestroy,
  ViewEncapsulation,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { NgbPaginationModule } from "@ng-bootstrap/ng-bootstrap";

import { ProductService } from "../../core/services/product.service";
import { Product } from "@/app/models/product.model";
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
    HeaderComponent,
    FooterComponent,
  ],
})
export class ProductComponentJLO implements OnInit, OnDestroy {

  products: Product[] = [];
  filteredProducts: Product[] = [];
  selectedProduct: Product | null = null;

  selectedType: number | null = null;
  brands: string[] = [];
  selectedBrand = "";
  selectedOrder = "recommended";
  searchText = "";

  showStaticModal = false;
  currentPage = 1;
  pageSize = 12;
  activeImageIndex = 0;

  constructor(
    private productService: ProductService
  ) { }

  /* ====== Normalizar textos ====== */
  private normalize(
    value: string | null | undefined
  ): string {
    return (value ?? "")
      .trim()
      .replace(/\s+/g, " ")
      .toLocaleLowerCase();
  }

  /* ====== Cargar productos ====== */
  ngOnInit(): void {
    this.productService.getPublicProductListJLO().subscribe({
      next: (res: Product[]) => {
        this.products = res;

        // Eliminar marcas duplicadas
        const uniqueBrands = new Map<string, string>();

        res.forEach((product) => {
          const brand = (product.brand ?? "")
            .trim()
            .replace(/\s+/g, " ");

          const key = this.normalize(brand);

          if (key && !uniqueBrands.has(key)) {
            uniqueBrands.set(key, brand);
          }
        });

        this.brands = Array.from(uniqueBrands.values())
          .sort((a, b) => a.localeCompare(b));

        this.applyFilters();
      },
      error: (err) => {
        console.error("Error al obtener productos:", err);
      },
    });
  }

  /* ====== Aplicar filtros ====== */
  applyFilters(): void {
    let result = [...this.products];

    // Marca
    if (this.selectedBrand) {
      const brand = this.normalize(this.selectedBrand);

      result = result.filter(
        (p) => this.normalize(p.brand) === brand
      );
    }

    // Tipo
    if (this.selectedType !== null) {
      result = result.filter(
        (p) => p.type === this.selectedType
      );
    }

    // Búsqueda
    const term = this.normalize(this.searchText);

    if (term) {
      result = result.filter((p) =>
        [p.name, p.brand, p.model].some(
          (value) => this.normalize(value).includes(term)
        )
      );
    }

    // Ordenamiento
    if (this.selectedOrder === "price-asc") {
      result.sort(
        (a, b) =>
          Number(a.price ?? 0) - Number(b.price ?? 0)
      );
    } else if (this.selectedOrder === "price-desc") {
      result.sort(
        (a, b) =>
          Number(b.price ?? 0) - Number(a.price ?? 0)
      );
    }

    this.filteredProducts = result;
    this.currentPage = 1;
  }

  /* ====== Reiniciar filtros ====== */
  resetFilters(): void {
    this.selectedBrand = "";
    this.selectedType = null;
    this.selectedOrder = "recommended";
    this.searchText = "";

    this.applyFilters();
  }

  /* ====== Stock ====== */
  // Sin dato de stock (null) no significa agotado: se consulta
  isSoldOut(product: Product): boolean {
    return product.stock != null && product.stock <= 0;
  }

  stockLabel(product: Product): string {
    if (product.stock == null) return "Consultar stock";
    return product.stock > 0 ? "Disponible" : "Agotado";
  }

  /* ====== Abrir modal ====== */
  openProductModal(product: Product): void {
    this.selectedProduct = product;
    this.activeImageIndex = 0;
    this.showStaticModal = true;

    document.body.style.overflow = "hidden";
  }

  /* ====== Cerrar modal ====== */
  closeStaticModal(): void {
    this.showStaticModal = false;
    this.selectedProduct = null;

    document.body.style.overflow = "";
  }

  /* ====== Liberar scroll ====== */
  ngOnDestroy(): void {
    document.body.style.overflow = "";
  }

  /* ====== Imagen siguiente ====== */
  nextImage(): void {
    const count = this.selectedProduct?.imgUrls?.length ?? 0;

    if (count > 0) {
      this.activeImageIndex =
        (this.activeImageIndex + 1) % count;
    }
  }

  /* ====== Imagen anterior ====== */
  prevImage(): void {
    const count = this.selectedProduct?.imgUrls?.length ?? 0;

    if (count > 0) {
      this.activeImageIndex =
        (this.activeImageIndex - 1 + count) % count;
    }
  }

  /* ====== WhatsApp ====== */
  getWhatsAppUrl(): string {
    const product = this.selectedProduct;

    const message =
      `Hola, estoy interesado en el producto: ${product?.name ?? ""}`;

    return (
      `https://wa.me/51920582662?text=` +
      encodeURIComponent(message)
    );
  }

  /* ====== Paginación ====== */
  get paginatedProducts(): Product[] {
    const start = (this.currentPage - 1) * this.pageSize;

    return this.filteredProducts.slice(
      start,
      start + this.pageSize
    );
  }
}
