import {
  Component,
  Input,
  Output,
  EventEmitter,
  TemplateRef,
  ViewChild,
  OnInit,
} from "@angular/core";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { CommonModule, NgForOf, NgIf } from "@angular/common";
import { Product } from "@/app/models/product.model";
import { ProductService } from "@core/services/product.service";
declare var bootstrap: any;

@Component({
  selector: "app-list-products",
  standalone: true,
  imports: [CommonModule, NgForOf, NgIf],
  templateUrl: "./list-products.component.html",
})
export class ListProductsComponent implements OnInit {
  @Input() displayedProducts: Product[] = [];
  @Input() remove!: (id: number) => void;

  @Output() openPhoto = new EventEmitter<string[]>();
  @Output() edit = new EventEmitter<Product>();
  @Output() toggleStatus = new EventEmitter<{ id: number; status: boolean }>();

  @ViewChild("deleteConfirmModal") deleteConfirmModal!: TemplateRef<any>;
  sortField: 'name' | 'brand' | 'price' | 'stock' | null = null;
  sortDirection: 'asc' | 'desc' | null = null;
  originalProducts: Product[] = [];

  errorMessage: string | null = null;
  selectedDescription: string = "";
  productToDelete: Product | null = null;
  productTypes: { [key: number]: string } = {
    1: "Laptop",
    2: "Tablet",
    3: "Smartphone",
    4: "Accesorio",
    5: "Otros",
    6: "Otros",
    7: "JL Originals",
    // Agrega más si usas más tipos
  };
  constructor(
    private productService: ProductService,
    private modalService: NgbModal
  ) { }

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.productService.getPublicProductListJLO().subscribe((data) => {
      this.originalProducts = [...data];
      this.displayedProducts = data;
    });
  }

  onToggleStatus(product: Product): void {
    product.status = !product.status;
    this.toggleStatus.emit({ id: product.id!, status: product.status });
  }

  showDescription(description: string): void {
    this.selectedDescription = description;
    const modal = new bootstrap.Modal(
      document.getElementById("descriptionModal")
    );
    modal.show();
  }

  confirmDelete(product: Product): void {
    this.productToDelete = product;
    this.errorMessage = null;
    this.modalService.open(this.deleteConfirmModal, { centered: true });
  }

  deleteProduct(): void {
    if (!this.productToDelete) return;

    this.productService.deleteProduct(this.productToDelete.id!).subscribe({
      next: () => {
        this.productToDelete = null;
        this.modalService.dismissAll();
        this.loadProducts(); // 🔄 Refresca lista
        this.errorMessage = null;

      },
      error: () => {
        this.errorMessage = "Error al eliminar el producto";
        //this.modalService.dismissAll();
      },
    });
  }

  sortBy(field: 'name' | 'brand' | 'price' | 'stock'): void {
    if (this.sortField !== field) {
      this.sortField = field;
      this.sortDirection = 'asc';
    } else if (this.sortDirection === 'asc') {
      this.sortDirection = 'desc';
    } else if (this.sortDirection === 'desc') {
      this.sortDirection = null;
      this.sortField = null;
      this.displayedProducts = [...this.originalProducts];
      return;
    }

    if (this.sortField && this.sortDirection) {
      this.displayedProducts = [...this.displayedProducts].sort((a, b) => {
        const aValue = a[this.sortField!];
        const bValue = b[this.sortField!];

        // Normalizar valores: convertir a string o number y manejar null/undefined
        const valA = aValue ?? '';
        const valB = bValue ?? '';

        if (typeof valA === 'string' && typeof valB === 'string') {
          return this.sortDirection === 'asc'
            ? valA.localeCompare(valB)
            : valB.localeCompare(valA);
        }

        if (typeof valA === 'number' && typeof valB === 'number') {
          return this.sortDirection === 'asc' ? valA - valB : valB - valA;
        }

        return 0; // fallback por si los tipos no coinciden
      });
    }
  }


}
