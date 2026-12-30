import { Component, EventEmitter, OnInit, Output } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { HttpClient } from "@angular/common/http";
import { firstValueFrom, forkJoin } from "rxjs";
import { ProductService } from "@core/services/product.service";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { Product } from "@/app/models/product.model";

type CatalogItem = Pick<
  Product,
  "name" | "brand" | "model" | "description" | "price"
> & { images: string[] };

type Row = {
  item: CatalogItem;
  selected: boolean;
  /** Vacío: la web muestra "Consultar stock" */
  stock: number | null;
  state: "pending" | "saving" | "done" | "exists" | "error";
  error?: string;
};

/** Carga en JL Originals los productos del catálogo PDF, uno por uno. */
@Component({
  selector: "app-import-catalog",
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: "./import-catalog.component.html",
  // Deja que solo el listado haga scroll dentro del modal
  styles: [":host { display: contents; }"],
})
export class ImportCatalogComponent implements OnInit {
  @Output() close = new EventEmitter<void>();
  @Output() imported = new EventEmitter<void>();

  rows: Row[] = [];
  isRunning = false;
  loadError = false;

  constructor(
    private http: HttpClient,
    private productService: ProductService,
    private firebaseStorage: FirebaseStorageService
  ) {}

  ngOnInit(): void {
    // Sin la lista actual no se puede importar: se duplicarían productos
    forkJoin({
      items: this.http.get<CatalogItem[]>("assets/catalogo-jl/catalogo.json"),
      existing: this.productService.getAdminProductListJLO(),
    }).subscribe({
        next: ({ items, existing }) => {
          const names = new Set(existing.map((p) => this.key(p.name)));
          this.rows = items.map((item) => {
            const exists = names.has(this.key(item.name));
            return {
              item,
              selected: !exists,
              stock: null,
              state: exists ? "exists" : "pending",
            };
          });
        },
        error: () => (this.loadError = true),
      });
  }

  get queue(): Row[] {
    return this.rows.filter(
      (r) => r.selected && (r.state === "pending" || r.state === "error")
    );
  }

  count(state: Row["state"]): number {
    return this.rows.filter((r) => r.state === state).length;
  }

  async run(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;

    for (const row of this.queue) {
      row.state = "saving";
      try {
        await this.create(row);
        row.state = "done";
      } catch (err: any) {
        console.error(`Error al importar ${row.item.name}:`, err);
        row.state = "error";
        row.error =
          err?.status === 401 || err?.status === 403
            ? "Tu sesión expiró. Vuelve a iniciar sesión."
            : err?.error?.details || err?.message || "No se pudo crear.";
        // Sin sesión fallarían todos los demás
        if (err?.status === 401 || err?.status === 403) break;
      }
    }

    this.isRunning = false;
    if (this.count("done")) this.imported.emit();
  }

  private async create({ item, stock }: Row): Promise<void> {
    const { images, ...data } = item;
    const imgUrls: string[] = [];

    for (const path of images) {
      const blob = await firstValueFrom(
        this.http.get(path, { responseType: "blob" })
      );
      const name = path.split("/").pop()!;
      imgUrls.push(
        await this.firebaseStorage.uploadImage(
          new File([blob], name, { type: "image/webp" }),
          "products"
        )
      );
    }

    await firstValueFrom(
      this.productService.postProduct({
        ...data,
        stock,
        discount: null,
        warranty: null,
        distributor: "JL Originals",
        sku: "00001",
        type: 7,
        status: true,
        imgUrls,
      })
    );
  }

  private key(name: string): string {
    return name.trim().replace(/\s+/g, " ").toLowerCase();
  }
}
