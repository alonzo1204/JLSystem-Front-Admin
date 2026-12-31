import {
  Component,
  Input,
  Output,
  EventEmitter,
  TemplateRef,
  ViewChild,
} from "@angular/core";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { NgIf } from "@angular/common";
import { Product } from "@/app/models/product.model";
import { ProductService } from "@core/services/product.service";
import { MasterDetailComponent } from "@/app/shared/master-detail/master-detail.component";

@Component({
  selector: "app-list-products",
  standalone: true,
  imports: [NgIf, MasterDetailComponent],
  templateUrl: "./list-products.component.html",
})
export class ListProductsComponent {
  @Input() displayedProducts: Product[] = [];

  @Output() openPhoto = new EventEmitter<string[]>();
  /** Se eliminó un registro */
  @Output() changed = new EventEmitter<void>();
  @Output() edit = new EventEmitter<Product>();
  @Output() toggleStatus = new EventEmitter<{ id: number; status: boolean }>();

  @ViewChild("deleteConfirmModal") deleteConfirmModal!: TemplateRef<any>;

  errorMessage: string | null = null;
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



  onToggleStatus(product: Product): void {
    product.status = !product.status;
    this.toggleStatus.emit({ id: product.id!, status: product.status });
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
        this.changed.emit();
        this.errorMessage = null;

      },
      error: () => {
        this.errorMessage = "Error al eliminar el producto";
      },
    });
  }



}
