import {
  Component,
  Input,
  Output,
  EventEmitter,
  ViewChild,
  TemplateRef,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { ProductService } from "@core/services/product.service";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { Product } from "@/app/models/product.model";

@Component({
  selector: "app-edit-product",
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: "./edit-products.component.html",
})
export class EditProductsComponent {
  @Input() selectedProduct!: Product;
  @Input() isLoadingImage!: boolean;
  @Input() modalRef!: any;

  @Output() close = new EventEmitter<void>();
  @Output() updated = new EventEmitter<void>();

  @ViewChild("updateSuccessModal") updateSuccessModal!: TemplateRef<any>;

  showValidation = false;
  uploadedImages: string[] = [];

  constructor(
    private modalService: NgbModal,
    private productService: ProductService,
    private firebaseStorage: FirebaseStorageService
  ) {}

  /* ====== Subida de múltiples imágenes ====== */
  async onFilesSelected(event: any) {
    const maxImages = 4;
    const files: File[] = Array.from(event.target.files);
    const currentCount = this.selectedProduct.imgUrls?.length || 0;
    const remainingSlots = maxImages - currentCount;

    if (files.length > remainingSlots) {
      alert(`Solo puedes subir ${remainingSlots} imágenes más.`);
      return;
    }

    this.isLoadingImage = true;

    try {
      for (const file of files) {
        const url = await this.firebaseStorage.uploadImage(file, 'products');
        this.selectedProduct.imgUrls?.push(url);
      }
    } catch (err: any) {
      alert(err.message || "Error al subir imagen");
    } finally {
      this.isLoadingImage = false;
    }
  }

  /* ====== Eliminar una imagen ====== */
  removeImage(index: number): void {
    if (this.selectedProduct.imgUrls && index >= 0) {
      this.selectedProduct.imgUrls.splice(index, 1);
    }
  }

  /* ====== Guardar producto ====== */
  updateProduct(): void {
    const p = this.selectedProduct;

    if (!p.name.trim() || p.price == null || p.price <= 0) {
      this.showValidation = true;
      return;
    }

    this.showValidation = false;

    const updatedData: Partial<Product> = {
      ...p,
      imgUrls: p.imgUrls || [],
    };

    this.productService.updateProduct(p.id!, updatedData).subscribe({
      next: () => {
        this.updated.emit();
        this.modalRef.close();
        this.openSuccessModal();
      },
      error: () => alert("Error al actualizar el producto."),
    });
  }

  openSuccessModal(): void {
    const ref = this.modalService.open(this.updateSuccessModal, {
      centered: true,
    });
    ref.result.finally(() => {
      this.close.emit();
    });
  }
}
