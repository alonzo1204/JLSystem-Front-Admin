// src/app/views/products/components/add-products/add-products.component.ts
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
import {
  NgbModal,
  NgbModalModule,
  NgbModalRef,
} from "@ng-bootstrap/ng-bootstrap";
import { ProductService } from "@core/services/product.service";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { Product } from "@/app/models/product.model";

@Component({
  selector: "app-add-product",
  standalone: true,
  imports: [CommonModule, FormsModule, NgbModalModule],
  templateUrl: "./add-products.component.html",
})
export class AddProductsComponent {
  @Input() modalRef!: any;
  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();

  @ViewChild("createSuccessModal") createSuccessModal!: TemplateRef<any>;

  newProduct: Product = this.getEmptyProduct();
  uploadedImages: string[] = [];
  isLoadingImage = false;
  showValidation = false;

  constructor(
    private modalService: NgbModal,
    private productService: ProductService,
    private firebaseStorage: FirebaseStorageService
  ) {}

  /* ====== Subir múltiples imágenes a Firebase ====== */
  async onFilesSelected(event: any) {
    const maxImages = 4;
    const files: File[] = Array.from(event.target.files);
    const remainingSlots = maxImages - this.uploadedImages.length;

    if (files.length > remainingSlots) {
      alert(`Solo puedes subir ${remainingSlots} imágenes más.`);
      return;
    }

    this.isLoadingImage = true;

    try {
      for (const file of files) {
        const url = await this.firebaseStorage.uploadImage(file, 'products');
        this.uploadedImages.push(url);
      }
    } catch (err: any) {
      alert(err.message || "Error al subir imágenes");
    } finally {
      this.isLoadingImage = false;
    }
  }

  removeImage(index: number): void {
    this.uploadedImages.splice(index, 1);
  }

  /* ====== Crear producto ====== */
  createProduct(): void {
    this.showValidation = true;
    const p = this.newProduct;

    // Asignar imágenes
    p.imgUrls = [...this.uploadedImages];

    console.log("📦 Producto a enviar:", p);

    if (
      !p.name.trim() ||
      !p.brand.trim() ||
      !p.model.trim() ||
      !p.description.trim() ||
      !p.distributor.trim() ||
      p.price === 0 ||
      p.imgUrls.length === 0
    ) {
      alert("Por favor completa todos los campos obligatorios.");
      return;
    }

    this.productService.postProduct(p).subscribe({
      next: () => {
        this.created.emit();
        this.modalRef.close();
        this.openSuccessModal();
      },
      error: () => alert("Error al crear el producto."),
    });
  }

  /* ====== Mostrar modal de éxito y cerrar todo ====== */
  private openSuccessModal(): void {
    const ref = this.modalService.open(this.createSuccessModal, {
      centered: true,
    });
    ref.result.finally(() => {
      this.resetForm();
      this.modalRef.close();
      this.close.emit();
    });
  }

  /* ====== Reset del formulario ====== */
  private resetForm(): void {
    this.newProduct = this.getEmptyProduct();
    this.uploadedImages = [];
    this.isLoadingImage = false;
    this.showValidation = false;
  }

  /* ====== Objeto base vacío ====== */
  private getEmptyProduct(): Product {
    return {
      name: "",
      brand: "",
      model: "",
      description: "",
      distributor: "",
      price: null,
      discount: null,
      warranty: null,
      stock: null,
      sku: "",
      type: 1,
      status: true,
      imgUrls: [],
    };
  }
}
