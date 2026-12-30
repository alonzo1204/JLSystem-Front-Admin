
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

  @ViewChild("createSuccessModal")
  createSuccessModal!: TemplateRef<any>;

  newProduct: Product = this.getEmptyProduct();
  uploadedImages: string[] = [];
  isLoadingImage = false;
  showValidation = false;
  isSaving = false;

  constructor(
    private modalService: NgbModal,
    private productService: ProductService,
    private firebaseStorage: FirebaseStorageService
  ) { }

  /* ====== Subir múltiples imágenes a Firebase ====== */
  async onFilesSelected(event: Event): Promise<void> {
    const maxImages = 4;
    const input = event.target as HTMLInputElement;
    const files: File[] = Array.from(input.files ?? []);
    const remainingSlots = maxImages - this.uploadedImages.length;

    if (files.length > remainingSlots) {
      alert(`Solo puedes subir ${remainingSlots} imágenes más.`);
      input.value = "";
      return;
    }

    if (files.length === 0) return;

    this.isLoadingImage = true;

    try {
      for (const file of files) {
        const url = await this.firebaseStorage.uploadImage(
          file,
          "products"
        );
        this.uploadedImages.push(url);
      }
    } catch (err: any) {
      alert(err.message || "Error al subir imágenes");
    } finally {
      this.isLoadingImage = false;
      input.value = "";
    }
  }

  /* ====== Eliminar imagen ====== */
  removeImage(index: number): void {
    this.uploadedImages.splice(index, 1);
  }

  /* ====== Valores internos JL Originals ====== */
  private setJLOriginalsDefaults(): void {
    this.newProduct.sku = "00001";
    this.newProduct.distributor = "JL Originals";
    this.newProduct.type = 7;
  }

  /* ====== Crear producto ====== */
  createProduct(): void {
    if (this.isSaving || this.isLoadingImage) return;

    this.showValidation = true;

    // Garantizar valores internos antes de guardar
    this.setJLOriginalsDefaults();

    const p = this.newProduct;

    // Asignar imágenes
    p.imgUrls = [...this.uploadedImages];

    // Validar campos obligatorios
    if (
      !p.name?.trim() ||
      !p.brand?.trim() ||
      !p.model?.trim() ||
      !p.description?.trim() ||
      !p.distributor?.trim() ||
      p.price == null ||
      Number(p.price) <= 0 ||
      !Number.isFinite(Number(p.price)) ||
      p.imgUrls.length === 0
    ) {
      alert("Por favor completa todos los campos obligatorios.");
      return;
    }

    this.isSaving = true;

    this.productService.postProduct(p).subscribe({
      next: () => {
        this.isSaving = false;
        this.created.emit();
        this.modalRef.close();
        this.openSuccessModal();
      },
      error: (error) => {
        this.isSaving = false;
        console.error("Error al crear producto:", error);
        alert("Error al crear el producto.");
      },
    });
  }

  /* ====== Mostrar modal de éxito ====== */
  private openSuccessModal(): void {
    const ref = this.modalService.open(this.createSuccessModal, {
      centered: true,
    });

    ref.result.then(
      () => this.finishSuccessModal(),
      () => this.finishSuccessModal()
    );
  }

  private finishSuccessModal(): void {
    this.resetForm();
    this.close.emit();
  }

  /* ====== Reset del formulario ====== */
  private resetForm(): void {
    this.newProduct = this.getEmptyProduct();
    this.uploadedImages = [];
    this.isLoadingImage = false;
    this.showValidation = false;
    this.isSaving = false;
  }

  /* ====== Objeto base ====== */
  private getEmptyProduct(): Product {
    return {
      name: "",
      brand: "",
      model: "",
      description: "",
      distributor: "JL Originals",
      price: null,
      discount: null,
      warranty: null,
      stock: null,
      sku: "00001",
      type: 7,
      status: true,
      imgUrls: [],
    };
  }
}
