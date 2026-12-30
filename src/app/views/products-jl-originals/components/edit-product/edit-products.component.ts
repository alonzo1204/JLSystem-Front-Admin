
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
  @Input() isLoadingImage = false;
  @Input() modalRef!: any;

  @Output() close = new EventEmitter<void>();
  @Output() updated = new EventEmitter<void>();

  @ViewChild("updateSuccessModal")
  updateSuccessModal!: TemplateRef<any>;

  showValidation = false;
  uploadedImages: string[] = [];
  isSaving = false;

  constructor(
    private modalService: NgbModal,
    private productService: ProductService,
    private firebaseStorage: FirebaseStorageService
  ) { }

  /* ====== Valores internos JL Originals ====== */
  private setJLOriginalsDefaults(): void {
    this.selectedProduct.sku = "00001";
    this.selectedProduct.distributor = "JL Originals";
    this.selectedProduct.type = 7;
  }

  /* ====== Subida de múltiples imágenes ====== */
  async onFilesSelected(event: Event): Promise<void> {
    const maxImages = 4;
    const input = event.target as HTMLInputElement;
    const files: File[] = Array.from(input.files ?? []);

    const currentCount = this.selectedProduct.imgUrls?.length ?? 0;
    const remainingSlots = maxImages - currentCount;

    if (files.length > remainingSlots) {
      alert(`Solo puedes subir ${remainingSlots} imágenes más.`);
      input.value = "";
      return;
    }

    if (files.length === 0) return;

    this.isLoadingImage = true;

    try {
      if (!this.selectedProduct.imgUrls) {
        this.selectedProduct.imgUrls = [];
      }

      for (const file of files) {
        const url = await this.firebaseStorage.uploadImage(
          file,
          "products"
        );

        this.selectedProduct.imgUrls.push(url);
      }
    } catch (err: any) {
      console.error("Error al subir imágenes:", err);
      alert(err.message || "Error al subir imagen");
    } finally {
      this.isLoadingImage = false;
      input.value = "";
    }
  }

  /* ====== Eliminar una imagen ====== */
  removeImage(index: number): void {
    if (
      this.selectedProduct.imgUrls &&
      index >= 0 &&
      index < this.selectedProduct.imgUrls.length
    ) {
      this.selectedProduct.imgUrls.splice(index, 1);
    }
  }

  /* ====== Guardar producto ====== */
  updateProduct(): void {
    if (this.isSaving || this.isLoadingImage) return;

    this.showValidation = true;

    const p = this.selectedProduct;

    // Validar campos obligatorios
    if (
      !p.name?.trim() ||
      !p.brand?.trim() ||
      p.price == null ||
      Number(p.price) <= 0 ||
      !Number.isFinite(Number(p.price))
    ) {
      alert("Por favor completa los campos obligatorios.");
      return;
    }

    // Garantizar valores internos JL Originals
    this.setJLOriginalsDefaults();

    this.showValidation = false;
    this.isSaving = true;

    // Preparar datos para actualizar
    const updatedData: Partial<Product> = {
      ...p,
      sku: "00001",
      distributor: "JL Originals",
      type: 7,
      imgUrls: [...(p.imgUrls ?? [])],
    };

    this.productService.updateProduct(p.id!, updatedData).subscribe({
      next: () => {
        this.isSaving = false;
        this.updated.emit();
        this.modalRef.close();
        this.openSuccessModal();
      },
      error: (error) => {
        this.isSaving = false;
        console.error("Error al actualizar el producto:", error);
        alert("Error al actualizar el producto.");
      },
    });
  }

  /* ====== Mostrar modal de éxito ====== */
  openSuccessModal(): void {
    const ref = this.modalService.open(this.updateSuccessModal, {
      centered: true,
    });

    ref.result.then(
      () => this.close.emit(),
      () => this.close.emit()
    );
  }
}
